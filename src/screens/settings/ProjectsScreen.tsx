import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Button,
  Chip,
  Dialog,
  Divider,
  Portal,
  Snackbar,
  Text,
  TextInput,
} from 'react-native-paper';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { useAuth } from '../../features/auth/hooks/useAuth';
import {
  AreaSummary,
  ProjectOverviewResponse,
  projectsApi,
  ProjectSummary,
} from '../../api/endpoints/projects.api';
import { LifeArea } from '../../api/schemas/memory.schema';
import { ApiError } from '../../types/contracts';
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

const AREA_OPTIONS: Array<{ key: LifeArea; label: string }> = [
  { key: 'work', label: 'Work' },
  { key: 'studies', label: 'Studies' },
  { key: 'personal', label: 'Personal' },
  { key: 'health', label: 'Health' },
  { key: 'family', label: 'Family' },
  { key: 'projects', label: 'Projects' },
];

export function ProjectsScreen() {
  const p = useAppPalette();
  const dialogStyle = {
    backgroundColor: p.dialogBg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: p.dialogBorder,
  };

  const { isPreviewSession } = useAuth();
  const [areas, setAreas] = useState<AreaSummary[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(!isPreviewSession);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newArea, setNewArea] = useState<LifeArea>('projects');
  const [newDesc, setNewDesc] = useState('');
  const [saving, setSaving] = useState(false);

  const [selectedProject, setSelectedProject] = useState<ProjectOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [snackbar, setSnackbar] = useState('');

  const loadData = async () => {
    if (isPreviewSession) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await projectsApi.listProjectsAndAreas();
      setAreas(data.areas || []);
      setProjects(data.projects || []);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Could not load projects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isPreviewSession]);

  const handleCreate = async () => {
    if (newName.trim().length < 2) {
      setSnackbar('Project name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      await projectsApi.createProject({
        name: newName.trim(),
        area: newArea,
        description: newDesc.trim() || undefined,
      });
      setCreateOpen(false);
      setNewName('');
      setNewDesc('');
      await loadData();
      setSnackbar('Project created.');
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not create project.');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenProject = async (projectId: string) => {
    setOverviewLoading(true);
    try {
      const data = await projectsApi.getProjectOverview(projectId);
      setSelectedProject(data);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not load project details.');
    } finally {
      setOverviewLoading(false);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    try {
      await projectsApi.deleteProject(projectId);
      setSelectedProject(null);
      await loadData();
      setSnackbar('Project deleted (memories kept safely).');
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not delete project.');
    }
  };

  if (isPreviewSession) {
    return (
      <ScreenContainer>
        <SurfaceCard style={styles.card}>
          <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>Projects & Life Areas</Text>
          <Text style={[styles.caption, { color: p.textSecondary }]}>
            Sign in to organize your memories into life areas and projects.
          </Text>
        </SurfaceCard>
      </ScreenContainer>
    );
  }

  if (loading) {
    return (
      <ScreenContainer>
        <LoadingState message="Loading projects & life areas..." />
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer>
        <SurfaceCard>
          <ErrorState message={error} onRetry={loadData} />
        </SurfaceCard>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <SurfaceCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>Life Areas</Text>
        <View style={styles.areaGrid}>
          {areas.map((a) => (
            <View
              key={a.area}
              style={[
                styles.areaTile,
                { backgroundColor: p.inputBg, borderColor: p.glassBorder },
              ]}
            >
              <Text style={[styles.areaName, { color: p.accent }]}>{a.area.toUpperCase()}</Text>
              <Text style={[styles.areaCount, { color: p.textPrimary }]}>{a.pending} pending</Text>
              <Text style={[styles.caption, { color: p.textSecondary }]}>{a.total} total</Text>
            </View>
          ))}
        </View>
      </SurfaceCard>

      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>
          Your Projects ({projects.length})
        </Text>
        <Button mode="contained-tonal" compact icon="plus" onPress={() => setCreateOpen(true)}>
          New Project
        </Button>
      </View>

      {projects.length === 0 ? (
        <SurfaceCard style={styles.card}>
          <Text style={[styles.caption, { color: p.textSecondary }]}>
            No projects yet. Create one (for example, "MemoSphere Launch" or "Semester Exams") to group tasks, notes, and alarms together.
          </Text>
        </SurfaceCard>
      ) : (
        projects.map((proj) => (
          <SurfaceCard key={proj.id} style={styles.card}>
            <View style={styles.headerRow}>
              <View style={styles.flex1}>
                <Text style={[styles.projectTitle, { color: p.textPrimary }]}>{proj.name}</Text>
                <Text style={[styles.caption, { color: p.textSecondary }]}>
                  Area: {proj.area.toUpperCase()} · {proj.pending_follow_ups} pending · {proj.scheduled_alarms} alarms
                </Text>
              </View>
              <Button mode="outlined" compact onPress={() => handleOpenProject(proj.id)}>
                Open
              </Button>
            </View>
            {proj.description ? (
              <Text style={[styles.body, { color: p.textSecondary }]}>{proj.description}</Text>
            ) : null}
          </SurfaceCard>
        ))
      )}

      {overviewLoading ? <ActivityIndicator style={{ marginTop: 12 }} /> : null}

      <Portal>
        <Dialog style={dialogStyle} visible={createOpen} onDismiss={() => setCreateOpen(false)}>
          <Dialog.Title>New Project</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <TextInput
              label="Project name"
              value={newName}
              onChangeText={setNewName}
              mode="outlined"
              placeholder="e.g., MemoSphere Launch"
              textColor={p.textPrimary}
              outlineColor={p.dialogBorder}
              activeOutlineColor={p.accent}
              style={{ backgroundColor: p.dialogInputBg }}
            />
            <Text style={[styles.caption, { color: p.textSecondary }]}>Life Area:</Text>
            <View style={styles.chipWrap}>
              {AREA_OPTIONS.map((opt) => {
                const active = newArea === opt.key;
                return (
                  <Chip
                    key={opt.key}
                    compact
                    selected={active}
                    style={{
                      backgroundColor: active ? p.accent : p.dialogInputBg,
                      borderColor: active ? p.accent : p.dialogBorder,
                      borderWidth: 1,
                    }}
                    textStyle={{
                      color: active ? '#FFFFFF' : p.textPrimary,
                      fontWeight: '600',
                      fontSize: 12,
                    }}
                    onPress={() => setNewArea(opt.key)}
                  >
                    {opt.label}
                  </Chip>
                );
              })}
            </View>
            <TextInput
              label="Short description (optional)"
              value={newDesc}
              onChangeText={setNewDesc}
              mode="outlined"
              multiline
              textColor={p.textPrimary}
              outlineColor={p.dialogBorder}
              activeOutlineColor={p.accent}
              style={{ backgroundColor: p.dialogInputBg }}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setCreateOpen(false)}>Cancel</Button>
            <Button mode="contained" loading={saving} disabled={saving} onPress={handleCreate}>
              Create
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog style={dialogStyle} visible={Boolean(selectedProject)} onDismiss={() => setSelectedProject(null)}>
          <Dialog.Title>{selectedProject?.project.name}</Dialog.Title>
          <Dialog.ScrollArea style={styles.scrollArea}>
            <ScrollView contentContainerStyle={styles.dialogContent}>
              <Text style={[styles.subHeader, { color: p.accent }]}>
                Pending Follow-Ups ({selectedProject?.pending_follow_ups.length || 0})
              </Text>
              {selectedProject?.pending_follow_ups.length ? (
                selectedProject.pending_follow_ups.map((m) => (
                  <View
                    key={m.id}
                    style={[styles.itemBox, { backgroundColor: p.dialogInputBg, borderColor: p.glassBorder }]}
                  >
                    <Text style={[styles.itemTitle, { color: p.textPrimary }]}>{m.title}</Text>
                    <Text style={[styles.caption, { color: p.textSecondary }]}>{m.summary}</Text>
                  </View>
                ))
              ) : (
                <Text style={[styles.caption, { color: p.textSecondary }]}>
                  Nothing pending for this project.
                </Text>
              )}

              <Divider style={{ backgroundColor: p.divider }} />

              <Text style={[styles.subHeader, { color: p.accent }]}>
                Completed Memories ({selectedProject?.completed_memories.length || 0})
              </Text>
              {selectedProject?.completed_memories.length ? (
                selectedProject.completed_memories.map((m) => (
                  <View
                    key={m.id}
                    style={[styles.itemBox, { backgroundColor: p.dialogInputBg, borderColor: p.glassBorder }]}
                  >
                    <Text style={[styles.itemTitle, { color: p.textPrimary }]}>{m.title}</Text>
                    <Text style={[styles.caption, { color: p.textSecondary }]}>{m.summary}</Text>
                  </View>
                ))
              ) : (
                <Text style={[styles.caption, { color: p.textSecondary }]}>No completed items yet.</Text>
              )}

              <Divider style={{ backgroundColor: p.divider }} />

              <Text style={[styles.subHeader, { color: p.accent }]}>
                Scheduled Alarms ({selectedProject?.scheduled_alarms.length || 0})
              </Text>
              {selectedProject?.scheduled_alarms.length ? (
                selectedProject.scheduled_alarms.map((a) => (
                  <View
                    key={a.id}
                    style={[styles.itemBox, { backgroundColor: p.dialogInputBg, borderColor: p.glassBorder }]}
                  >
                    <Text style={[styles.itemTitle, { color: p.textPrimary }]}>{a.label}</Text>
                    <Text style={[styles.caption, { color: p.textSecondary }]}>
                      {new Date(a.trigger_at).toLocaleString()}
                    </Text>
                  </View>
                ))
              ) : (
                <Text style={[styles.caption, { color: p.textSecondary }]}>
                  No alarms linked to this project.
                </Text>
              )}
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            {selectedProject ? (
              <Button
                textColor={p.danger}
                onPress={() => handleDeleteProject(selectedProject.project.id)}
              >
                Delete Project
              </Button>
            ) : null}
            <Button onPress={() => setSelectedProject(null)}>Close</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar('')} duration={2600}>
        {snackbar}
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { gap: theme.spacing.sm },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  flex1: { flex: 1 },
  sectionTitle: { fontSize: 17, fontWeight: '700', lineHeight: 22 },
  projectTitle: { fontSize: 15, fontWeight: '600', lineHeight: 20 },
  caption: { fontSize: 12, lineHeight: 17 },
  body: { fontSize: 14, lineHeight: 20 },
  areaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  areaTile: {
    width: '30%',
    flexGrow: 1,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    padding: theme.spacing.sm,
    gap: 2,
  },
  areaName: { fontSize: 11, fontWeight: '700' },
  areaCount: { fontSize: 13, fontWeight: '700' },
  dialogContent: { gap: theme.spacing.sm, paddingVertical: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  scrollArea: { maxHeight: 360, paddingHorizontal: 0 },
  subHeader: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  itemBox: { padding: 8, borderRadius: theme.radius.sm, borderWidth: 1, gap: 2 },
  itemTitle: { fontSize: 13, fontWeight: '600' },
});
