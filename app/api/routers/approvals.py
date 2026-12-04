import json
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.websocket.manager import ws_manager
from app.db.database import get_db
from app.db.models.alarm import Alarm
from app.db.models.approval import AuditLog, Detection, SuggestedAction
from app.db.models.memory import Memory
from app.db.models.user import User, UserSettings
from app.schemas.alarm import AlarmResponse
from app.schemas.approval import (
    ApprovalActionResultResponse,
    DetectionGroupResponse,
    EditSuggestionRequest,
    RejectSuggestionRequest,
    SuggestedActionResponse,
)
from app.security.auth import get_current_user
from app.services.event_state_engine import record_memory_history
from app.services.nl_reminder import parse_natural_reminder
from app.services.priority_learner import log_feedback
from app.services.semantic_memory import attach_embedding_if_available

router = APIRouter(prefix="/approvals", tags=["approvals"])


@router.get("", response_model=list[DetectionGroupResponse])
def list_approvals(
    status_filter: str = Query(default="pending", alias="status"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    detections = db.scalars(
        select(Detection)
        .where(Detection.user_id == current_user.id)
        .order_by(Detection.detected_at.desc())
    ).all()

    results: list[DetectionGroupResponse] = []
    for d in detections:
        stmt = select(SuggestedAction).where(
            SuggestedAction.detection_id == d.id,
            SuggestedAction.user_id == current_user.id,
        )
        if status_filter and status_filter != "all":
            stmt = stmt.where(SuggestedAction.status == status_filter)
        stmt = stmt.order_by(SuggestedAction.created_at.asc())
        actions = db.scalars(stmt).all()
        if actions:
            results.append(DetectionGroupResponse.from_orm_detection(d, actions))
    return results


@router.post("/{suggestion_id}/approve", response_model=ApprovalActionResultResponse)
async def approve_suggestion(
    suggestion_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    action = db.scalar(
        select(SuggestedAction).where(
            SuggestedAction.id == suggestion_id,
            SuggestedAction.user_id == current_user.id,
        )
    )
    if not action:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "SUGGESTION_NOT_FOUND", "message": "Suggested action not found."},
        )
    if action.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "ALREADY_DECIDED", "message": f"Suggestion is already {action.status}."},
        )

    detection = db.get(Detection, action.detection_id)
    payload_data = {}
    try:
        payload_data = json.loads(action.edited_payload_json or action.proposed_payload_json or "{}")
    except Exception:
        payload_data = {}

    created_alarm: Alarm | None = None
    explicit_contact = (detection.contact or "").strip() or None if detection else None
    user_settings = db.get(UserSettings, current_user.id)
    tz_name = getattr(user_settings, "timezone", "Asia/Kolkata") if user_settings else "Asia/Kolkata"

    if action.action_type == "save_memory":
        mem = Memory(
            user_id=current_user.id,
            title=action.title,
            summary=action.description,
            source=detection.source if detection else "screen",
            memory_type=str(payload_data.get("memory_type", "commitment")),
            contact=explicit_contact,
            contact_linked_by="explicit_name" if explicit_contact else None,
            contact_linked_at=datetime.now(timezone.utc) if explicit_contact else None,
            event_time=payload_data.get("event_time"),
            is_test_data=bool(detection.is_test_data) if detection else False,
        )
        attach_embedding_if_available(mem)
        db.add(mem)
        db.flush()
        record_memory_history(
            db=db,
            memory_id=mem.id,
            user_id=current_user.id,
            event_stage="created",
            new_value=mem.event_time or mem.title,
            reason="Memory created after explicit user approval.",
        )
        action.executed_memory_id = mem.id
        action.status = "completed"
        result_msg = "Approved and saved to Unified Memory."

    elif action.action_type == "create_alarm":
        lead_hours = int(payload_data.get("lead_hours") or (user_settings.meeting_lead_hours if user_settings else 5))
        trigger_at = datetime.now(timezone.utc) + timedelta(hours=1)
        created_alarm = Alarm(
            user_id=current_user.id,
            label=action.title,
            channel=detection.source if detection else "manual",
            contact=explicit_contact,
            trigger_at=trigger_at,
            lead_hours=lead_hours,
            repeat_rule="none",
            enabled=True,
            status="scheduled",
        )
        db.add(created_alarm)
        db.flush()
        action.status = "completed"
        result_msg = "Approved and scheduled in Alarms."

    elif action.action_type == "update_event_time":
        mem_id = payload_data.get("memory_id")
        alarm_id = payload_data.get("alarm_id")
        new_time_str = str(payload_data.get("new_time") or "").strip()
        prev_time_str = str(payload_data.get("previous_time") or "").strip()

        mem = db.scalar(select(Memory).where(Memory.id == mem_id, Memory.user_id == current_user.id)) if mem_id else None
        if mem:
            mem.event_time = new_time_str or mem.event_time
            attach_embedding_if_available(mem)
            db.add(mem)
            record_memory_history(
                db=db,
                memory_id=mem.id,
                user_id=current_user.id,
                event_stage="rescheduled",
                previous_value=prev_time_str or None,
                new_value=new_time_str or None,
                reason="Event rescheduled after explicit user approval.",
            )
            action.executed_memory_id = mem.id

        if alarm_id:
            alarm = db.scalar(select(Alarm).where(Alarm.id == alarm_id, Alarm.user_id == current_user.id))
            if alarm and new_time_str:
                parsed = parse_natural_reminder(new_time_str, timezone_name=tz_name)
                if parsed.get("trigger_at"):
                    alarm.trigger_at = datetime.fromisoformat(parsed["trigger_at"].replace("Z", "+00:00"))
                alarm.label = f"{alarm.label.split(' (moved')[0]} (moved to {new_time_str})"[:250]
                db.add(alarm)

        action.status = "completed"
        result_msg = f"Updated existing event schedule to {new_time_str} (no duplicate created)."

    elif action.action_type == "confirm_completion":
        mem_id = payload_data.get("memory_id")
        mem = db.scalar(select(Memory).where(Memory.id == mem_id, Memory.user_id == current_user.id)) if mem_id else None
        if mem:
            prev_status = mem.follow_up_status
            mem.follow_up_status = "completed"
            db.add(mem)
            record_memory_history(
                db=db,
                memory_id=mem.id,
                user_id=current_user.id,
                event_stage="completed",
                previous_value=prev_status,
                new_value="completed",
                reason="Follow-up completion confirmed by user.",
            )
            action.executed_memory_id = mem.id
        action.status = "completed"
        result_msg = "Follow-up confirmed as completed."

    elif action.action_type == "cancel_event":
        mem_id = payload_data.get("memory_id")
        alarm_id = payload_data.get("alarm_id")
        mem = db.scalar(select(Memory).where(Memory.id == mem_id, Memory.user_id == current_user.id)) if mem_id else None
        if mem:
            prev_status = mem.follow_up_status
            mem.follow_up_status = "cancelled"
            db.add(mem)
            record_memory_history(
                db=db,
                memory_id=mem.id,
                user_id=current_user.id,
                event_stage="cancelled",
                previous_value=prev_status,
                new_value="cancelled (no active reminder)",
                reason="Event cancelled after explicit user approval.",
            )
            action.executed_memory_id = mem.id

        if alarm_id:
            alarm = db.scalar(select(Alarm).where(Alarm.id == alarm_id, Alarm.user_id == current_user.id))
            if alarm:
                alarm.enabled = False
                alarm.status = "cancelled"
                db.add(alarm)

        action.status = "completed"
        result_msg = "Event marked cancelled and linked reminder disabled."

    else:
        # Save draft replies, tasks, and other approved suggestions to Unified Memory
        # so nothing disappears after approval (no external message is sent automatically).
        mem = Memory(
            user_id=current_user.id,
            title=action.title,
            summary=action.description,
            source=detection.source if detection else "screen",
            memory_type=action.action_type or "follow_up",
            contact=explicit_contact,
            contact_linked_by="explicit_name" if explicit_contact else None,
            contact_linked_at=datetime.now(timezone.utc) if explicit_contact else None,
            event_time=payload_data.get("event_time"),
            follow_up_status="pending",
            is_test_data=bool(detection.is_test_data) if detection else False,
        )
        attach_embedding_if_available(mem)
        db.add(mem)
        db.flush()
        record_memory_history(
            db=db,
            memory_id=mem.id,
            user_id=current_user.id,
            event_stage="created",
            new_value=mem.event_time or mem.title,
            reason=f"Saved to Memory after approving {action.action_type}.",
        )
        action.executed_memory_id = mem.id
        action.status = "completed"
        result_msg = "Approved and saved to Memory as a pending follow-up (no external message sent automatically)."

    log_feedback(
        db=db,
        user_id=current_user.id,
        suggestion_id=action.id,
        action_type=action.action_type,
        source=detection.source if detection else "screen",
        decision="approved",
        has_time=bool(payload_data.get("event_time") or payload_data.get("new_time")),
        has_contact=bool(explicit_contact),
    )

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="suggestion_approved",
            category="action",
            entity_type="suggested_action",
            entity_id=action.id,
            detail=f"Approved ({action.action_type}): {action.title}",
        )
    )
    db.add(action)
    db.commit()
    db.refresh(action)

    if created_alarm is not None:
        db.refresh(created_alarm)
        await ws_manager.broadcast_to_user(
            current_user.id, "alarm_created", AlarmResponse.from_orm_alarm(created_alarm).model_dump()
        )
    await ws_manager.broadcast_to_user(current_user.id, "approval_updated", {"id": action.id, "status": action.status})

    return ApprovalActionResultResponse(
        suggestion=SuggestedActionResponse.from_orm_action(action),
        message=result_msg,
    )


@router.patch("/{suggestion_id}", response_model=ApprovalActionResultResponse)
def edit_suggestion(
    suggestion_id: str,
    payload: EditSuggestionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    action = db.scalar(
        select(SuggestedAction).where(
            SuggestedAction.id == suggestion_id,
            SuggestedAction.user_id == current_user.id,
        )
    )
    if not action:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "SUGGESTION_NOT_FOUND", "message": "Suggested action not found."},
        )
    if action.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "NOT_EDITABLE", "message": "Only pending suggestions can be edited."},
        )

    edited_fields: list[str] = []
    new_title = payload.title.strip()
    new_desc = payload.description.strip()
    if new_title != action.title:
        edited_fields.append("title")
    if new_desc != action.description:
        edited_fields.append("description")
    if payload.edited_payload is not None:
        edited_fields.append("payload")
        if "event_time" in payload.edited_payload:
            edited_fields.append("time")

    action.title = new_title
    action.description = new_desc
    if payload.edited_payload is not None:
        action.edited_payload_json = json.dumps(payload.edited_payload)

    detection = db.get(Detection, action.detection_id)
    log_feedback(
        db=db,
        user_id=current_user.id,
        suggestion_id=action.id,
        action_type=action.action_type,
        source=detection.source if detection else "screen",
        decision="edited",
        has_time=bool(payload.edited_payload and payload.edited_payload.get("event_time")),
        has_contact=bool(detection and detection.contact),
        edited_fields=edited_fields or ["wording"],
    )

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="suggestion_edited",
            category="action",
            entity_type="suggested_action",
            entity_id=action.id,
            detail=f"Edited pending suggestion ({', '.join(edited_fields or ['wording'])}): {action.title}",
        )
    )
    db.add(action)
    db.commit()
    db.refresh(action)
    return ApprovalActionResultResponse(
        suggestion=SuggestedActionResponse.from_orm_action(action),
        message="Changes saved. Tap Approve when you are ready to confirm.",
    )


@router.post("/{suggestion_id}/reject", response_model=ApprovalActionResultResponse)
async def reject_suggestion(
    suggestion_id: str,
    payload: RejectSuggestionRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    action = db.scalar(
        select(SuggestedAction).where(
            SuggestedAction.id == suggestion_id,
            SuggestedAction.user_id == current_user.id,
        )
    )
    if not action:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "SUGGESTION_NOT_FOUND", "message": "Suggested action not found."},
        )
    if action.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "ALREADY_DECIDED", "message": f"Suggestion is already {action.status}."},
        )

    action.status = "rejected"
    action.rejection_reason = payload.reason.strip() if payload and payload.reason else None

    try:
        pdata = json.loads(action.proposed_payload_json or "{}")
    except Exception:
        pdata = {}

    # If user rejects a suspected completion, revert the memory cleanly back to pending
    if action.action_type == "confirm_completion" and pdata.get("memory_id"):
        mem = db.scalar(select(Memory).where(Memory.id == pdata["memory_id"], Memory.user_id == current_user.id))
        if mem and mem.follow_up_status == "completion_suspected":
            mem.follow_up_status = "pending"
            db.add(mem)
            record_memory_history(
                db=db,
                memory_id=mem.id,
                user_id=current_user.id,
                event_stage="reopened",
                previous_value="completion_suspected",
                new_value="pending",
                reason="User rejected suspected completion — kept as pending.",
            )

    detection = db.get(Detection, action.detection_id)
    log_feedback(
        db=db,
        user_id=current_user.id,
        suggestion_id=action.id,
        action_type=action.action_type,
        source=detection.source if detection else "screen",
        decision="rejected",
        has_time=bool(pdata.get("event_time") or pdata.get("new_time")),
        has_contact=bool(detection and detection.contact),
    )

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="suggestion_rejected",
            category="action",
            entity_type="suggested_action",
            entity_id=action.id,
            detail=f"Rejected: {action.title}",
        )
    )
    db.add(action)
    db.commit()
    db.refresh(action)
    await ws_manager.broadcast_to_user(current_user.id, "approval_updated", {"id": action.id, "status": action.status})
    return ApprovalActionResultResponse(
        suggestion=SuggestedActionResponse.from_orm_action(action),
        message="Suggestion rejected.",
    )


@router.post("/seed-test-data")
def seed_test_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    d1 = Detection(
        user_id=current_user.id,
        source="email",
        summary="Test email: Product partnership review meeting scheduled for Friday at 11:00 AM. Updated deck requested.",
        contact="Ananya Mehta (acmecorp.com)",
        classification_reason="Possible meeting: matched 'meeting' and a date/time signal.",
        pipeline_path="text_rule_plus_gemini",
        is_test_data=True,
    )
    db.add(d1)
    db.flush()

    db.add_all(
        [
            SuggestedAction(
                detection_id=d1.id,
                user_id=current_user.id,
                action_type="save_memory",
                title="Product Partnership Review — Friday 11:00 AM",
                description="Partnership review with Ananya Mehta on Friday at 11:00 AM; bring updated architecture deck.",
                proposed_payload_json=json.dumps({"memory_type": "meeting", "event_time": "Friday, 11:00 AM"}),
                status="pending",
                delivery_state="delivered",
                delivery_reason="Shown because this is a meeting with a scheduled time.",
            ),
            SuggestedAction(
                detection_id=d1.id,
                user_id=current_user.id,
                action_type="create_alarm",
                title="Advance Meeting Reminder (Friday 6:00 AM)",
                description="Trigger alarm 5 hours before the Friday 11:00 AM meeting with Ananya Mehta.",
                proposed_payload_json=json.dumps({"event_time": "Friday, 11:00 AM", "lead_hours": 5}),
                status="pending",
                delivery_state="delivered",
                delivery_reason="Shown because it is an alarm reminder for an upcoming meeting.",
            ),
        ]
    )

    d2 = Detection(
        user_id=current_user.id,
        source="call",
        summary="Test missed call: 2 unreturned missed calls from Rohan Sharma from 2 days ago.",
        contact="Rohan Sharma (+91 98450 22190)",
        classification_reason="Possible missed call: matched 'missed call'.",
        pipeline_path="text_rule_plus_gemini",
        is_test_data=True,
    )
    db.add(d2)
    db.flush()

    db.add_all(
        [
            SuggestedAction(
                detection_id=d2.id,
                user_id=current_user.id,
                action_type="save_memory",
                title="Unreturned Missed Call — Rohan Sharma",
                description="2 missed calls from Rohan Sharma 2 days ago; callback still pending.",
                proposed_payload_json=json.dumps({"memory_type": "follow_up", "event_time": "2 days ago"}),
                status="pending",
                delivery_state="delivered",
                delivery_reason="Shown because missed calls qualify as important follow-ups.",
            ),
            SuggestedAction(
                detection_id=d2.id,
                user_id=current_user.id,
                action_type="draft_reply",
                title="Draft Follow-Up Message for Rohan",
                description="Hi Rohan, sorry I missed your calls earlier—are you free to talk today?",
                proposed_payload_json=json.dumps({"channel": "whatsapp"}),
                status="pending",
                delivery_state="delivered",
                delivery_reason="Shown as a follow-up draft for an unreturned call.",
            ),
        ]
    )

    sample_mem = Memory(
        user_id=current_user.id,
        title="Send UI Feedback to Vikram Nair",
        summary="Test record: Vikram requested final sprint UI feedback before Thursday 4:00 PM.",
        source="whatsapp",
        memory_type="commitment",
        contact="Vikram Nair (Design Lead)",
        contact_linked_by="explicit_name",
        contact_linked_at=datetime.now(timezone.utc),
        event_time="Thursday, 4:00 PM",
        is_test_data=True,
    )
    attach_embedding_if_available(sample_mem)
    db.add(sample_mem)
    db.commit()

    return {"status": "seeded", "detections_created": 2, "memories_created": 1}
