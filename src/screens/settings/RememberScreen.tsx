import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, Divider, Snackbar, Text, TextInput } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import { SettingsStackParamList } from '../../navigation/types';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { useAuth } from '../../features/auth/hooks/useAuth';
import {
  projectsApi,
  ProjectSummary,
  RememberCaptureResponse,
} from '../../api/endpoints/projects.api';
import { LifeArea } from '../../api/schemas/memory.schema';
import { ApiError } from '../../types/contracts';
import { theme } from '../../theme';

type Props = NativeStackScreenProps<SettingsStackParamList, 'Remember'>;

const AREA_OPTIONS: Array<{ key: LifeArea; label: string }> = [
  { key: 'work', label: 'Work' },
  { key: 'studies', label: 'Studies' },
  { key: 'personal', label: 'Personal' },
  { key: 'health', label: 'Health' },
  { key: 'family', label: 'Family' },
  { key: 'projects', label: 'Projects' },
];

export function RememberScreen({ route }: Props) {
  const queryClient = useQueryClient();
  const { isPreviewSession } = useAuth();
  const [text, setText] = useState(route.params?.initialText || '');
  const [title, setTitle] = useState('');
  const [contact, setContact] = useState('');
  const [action, setAction] = useState<'save_memory' | 'create_reminder' | 'add_to_project'>('save_memory');
  const [lifeArea, setLifeArea] = useState<LifeArea>('personal');
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [parsedConfirm, setParsedConfirm] = useState<RememberCaptureResponse['parsed'] | null>(null);
  const [busy, setBusy] = useState(false);
  const [snackbar, setSnackbar] = useState('');

  useEffect(() => {
    if (route.params?.initialText) {
      setText(route.params.initialText);
      setParsedConfirm(null);
    }
  }, [route.params?.initialText]);

  useEffect(() => {
    if (!isPreviewSession) {
      projectsApi
        .listProjectsAndAreas()
        .then((res) => setProjects(res.projects || []))
        .catch(() => {});
    }
  }, [isPreviewSession]);

  const handleSubmit = async (confirmTriggerUtc?: string) => {
    if (isPreviewSession) {
      setSnackbar('Sign in to save items to MemoSphere.');
      return;
    }
    if (text.trim().length < 2) {
      setSnackbar('Paste or type something to remember first.');
      return;
    }
    setBusy(true);
    try {
      const res = await projectsApi.rememberCapture({
        text: text.trim(),
        action,
        title: title.trim() || undefined,
        life_area: lifeArea,
        project_id: selectedProjectId,
        contact: contact.trim() || undefined,
        source: 'shared',
        confirm_trigger_at: confirmTriggerUtc,
      });

      if (res.status === 'needs_confirmation' && res.parsed) {
        setParsedConfirm(res.parsed);
        setSnackbar(res.message);
        return;
      }

      setParsedConfirm(null);
      setText('');
      setTitle('');
      setContact('');
      queryClient.invalidateQueries({ queryKey: ['memories'] });
      queryClient.invalidateQueries({ queryKey: ['alarms'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      queryClient.invalidateQueries({ queryKey: ['daily-briefing'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setSnackbar(res.message);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not save captured item.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer>
      <SurfaceCard style={styles.card}>
        <Text style={styles.sectionTitle}>Remember This</Text>
        <Text style={styles.caption}>
          Shared from another app or typed directly — choose how MemoSphere should store it.
        </Text>

        <TextInput
          label="Text or note to remember"
          value={text}
          onChangeText={(v) => {
            setText(v);
            setParsedConfirm(null);
          }}
          mode="outlined"
          multiline
          numberOfLines={4}
          placeholder='e.g., "Call the electrician tomorrow after 5" or a shared message/link'
        />

        <TextInput
          label="Short title (optional)"
          value={title}
          onChangeText={setTitle}
          mode="outlined"
        />

        <Text style={styles.fieldLabel}>What should MemoSphere do?</Text>
        <View style={styles.chipWrap}>
          <Chip compact selected={action === 'save_memory'} onPress={() => setAction('save_memory')}>
            Save as Memory
          </Chip>
          <Chip compact selected={action === 'create_reminder'} onPress={() => setAction('create_reminder')}>
            Create Reminder
          </Chip>
          <Chip compact selected={action === 'add_to_project'} onPress={() => setAction('add_to_project')}>
            Add to Project
          </Chip>
        </View>

        <Divider />

        <Text style={styles.fieldLabel}>Life Area</Text>
        <View style={styles.chipWrap}>
          {AREA_OPTIONS.map((opt) => (
            <Chip
              key={opt.key}
              compact
              selected={lifeArea === opt.key}
              onPress={() => setLifeArea(opt.key)}
            >
              {opt.label}
            </Chip>
          ))}
        </View>

        {projects.length > 0 ? (
          <>
            <Text style={styles.fieldLabel}>Link to Project (optional)</Text>
            <View style={styles.chipWrap}>
              {projects.map((p) => (
                <Chip
                  key={p.id}
                  compact
                  selected={selectedProjectId === p.id}
                  onPress={() => setSelectedProjectId(selectedProjectId === p.id ? null : p.id)}
                >
                  {p.name}
                </Chip>
              ))}
            </View>
          </>
        ) : null}

        <TextInput
          label="Contact (optional)"
          value={contact}
          onChangeText={setContact}
          mode="outlined"
          placeholder="e.g., Rahul"
        />

        {parsedConfirm && parsedConfirm.ok && parsedConfirm.trigger_at_utc ? (
          <View style={styles.confirmBox}>
            <Text style={styles.confirmTitle}>Confirm Reminder Time</Text>
            <Text style={styles.caption}>When: {parsedConfirm.local_display}</Text>
            {parsedConfirm.note ? <Text style={styles.caption}>{parsedConfirm.note}</Text> : null}
            {parsedConfirm.conflicts && parsedConfirm.conflicts.length > 0 ? (
              <Text style={styles.warnText}>
                Heads up: {parsedConfirm.conflicts.length} nearby alarm(s) within 45 min.
              </Text>
            ) : null}
            <Button
              mode="contained"
              loading={busy}
              disabled={busy}
              onPress={() => handleSubmit(parsedConfirm.trigger_at_utc)}
            >
              Confirm & Schedule Reminder
            </Button>
          </View>
        ) : (
          <Button
            mode="contained"
            loading={busy}
            disabled={busy}
            onPress={() => handleSubmit()}
            style={styles.submitBtn}
          >
            {action === 'create_reminder' ? 'Parse & Preview Reminder' : 'Save to MemoSphere'}
          </Button>
        )}
      </SurfaceCard>

      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar('')} duration={2800}>
        {snackbar}
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { gap: theme.spacing.sm },
  sectionTitle: { ...theme.typography.titleMedium },
  fieldLabel: { ...theme.typography.titleSmall },
  caption: { ...theme.typography.caption },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  submitBtn: { borderRadius: theme.radius.md, marginTop: 4 },
  confirmBox: {
    backgroundColor: theme.colors.primarySoft,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.md,
    gap: 6,
  },
  confirmTitle: { fontSize: 13, fontWeight: '700', color: theme.colors.primary },
  warnText: { fontSize: 12, fontWeight: '600', color: theme.colors.warning },
});
