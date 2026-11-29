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
          <Text style={styles.sectionTitle}>Projects & Life Areas</Text>
          <Text style={styles.caption}>Sign in to organize your memories into life areas and projects.</Text>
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
        <Text style={styles.sectionTitle}>Life Areas</Text>
        <View style={styles.areaGrid}>
          {areas.map((a) => (
            <View key={a.area} style={styles.areaTile}>
              <Text style={styles.areaName}>{a.area.toUpperCase()}</Text>
              <Text style={styles.areaCount}>{a.pending} pending</Text>
              <Text style={styles.caption}>{a.total} total</Text>
            </View>
          ))}
        </View>
      </SurfaceCard>

      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Your Projects ({projects.length})</Text>
        <Button mode="contained-tonal" compact icon="plus" onPress={() => setCreateOpen(true)}>
          New Project
        </Button>
      </View>

      {projects.length === 0 ? (
        <SurfaceCard style={styles.card}>
          <Text style={styles.caption}>
            No projects yet. Create one (for example, "MemoSphere Launch" or "Semester Exams") to group tasks, notes, and alarms together.
          </Text>
        </SurfaceCard>
      ) : (
        projects.map((p) => (
          <SurfaceCard key={p.id} style={styles.card}>
            <View style={styles.headerRow}>
              <View style={styles.flex1}>
                <Text style={styles.projectTitle}>{p.name}</Text>
                <Text style={styles.caption}>
                  Area: {p.area.toUpperCase()} • {p.pending_follow_ups} pending • {p.scheduled_alarms} alarms
                </Text>
              </View>
              <Button mode="outlined" compact onPress={() => handleOpenProject(p.id)}>
                Open
              </Button>
            </View>
            {p.description ? <Text style={styles.body}>{p.description}</Text> : null}
          </SurfaceCard>
        ))
      )}

      {overviewLoading ? <ActivityIndicator style={{ marginTop: 12 }} /> : null}

      <Portal>
        <Dialog visible={createOpen} onDismiss={() => setCreateOpen(false)}>
          <Dialog.Title>New Project</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <TextInput
              label="Project name"
              value={newName}
              onChangeText={setNewName}
              mode="outlined"
              placeholder="e.g., MemoSphere Launch"
            />
            <Text style={styles.caption}>Life Area:</Text>
            <View style={styles.chipWrap}>
              {AREA_OPTIONS.map((opt) => (
                <Chip
                  key={opt.key}
                  compact
                  selected={newArea === opt.key}
                  onPress={() => setNewArea(opt.key)}
                >
                  {opt.label}
                </Chip>
              ))}
            </View>
            <TextInput
              label="Short description (optional)"
              value={newDesc}
              onChangeText={setNewDesc}
              mode="outlined"
              multiline
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setCreateOpen(false)}>Cancel</Button>
            <Button mode="contained" loading={saving} disabled={saving} onPress={handleCreate}>
              Create
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={Boolean(selectedProject)} onDismiss={() => setSelectedProject(null)}>
          <Dialog.Title>{selectedProject?.project.name}</Dialog.Title>
          <Dialog.ScrollArea style={styles.scrollArea}>
            <ScrollView contentContainerStyle={styles.dialogContent}>
              <Text style={styles.subHeader}>
                Pending Follow-Ups ({selectedProject?.pending_follow_ups.length || 0})
              </Text>
              {selectedProject?.pending_follow_ups.length ? (
                selectedProject.pending_follow_ups.map((m) => (
                  <View key={m.id} style={styles.itemBox}>
                    <Text style={styles.itemTitle}>{m.title}</Text>
                    <Text style={styles.caption}>{m.summary}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.caption}>Nothing pending for this project.</Text>
              )}

              <Divider />

              <Text style={styles.subHeader}>
                Completed Memories ({selectedProject?.completed_memories.length || 0})
              </Text>
              {selectedProject?.completed_memories.length ? (
                selectedProject.completed_memories.map((m) => (
                  <View key={m.id} style={styles.itemBox}>
                    <Text style={styles.itemTitle}>{m.title}</Text>
                    <Text style={styles.caption}>{m.summary}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.caption}>No completed items yet.</Text>
              )}

              <Divider />

              <Text style={styles.subHeader}>
                Scheduled Alarms ({selectedProject?.scheduled_alarms.length || 0})
              </Text>
              {selectedProject?.scheduled_alarms.length ? (
                selectedProject.scheduled_alarms.map((a) => (
                  <View key={a.id} style={styles.itemBox}>
                    <Text style={styles.itemTitle}>{a.label}</Text>
                    <Text style={styles.caption}>{new Date(a.trigger_at).toLocaleString()}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.caption}>No alarms linked to this project.</Text>
              )}
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            {selectedProject ? (
              <Button
                textColor={theme.colors.danger}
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
  sectionTitle: { ...theme.typography.titleMedium },
  projectTitle: { ...theme.typography.titleSmall },
  caption: { ...theme.typography.caption },
  body: { ...theme.typography.body },
  areaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  areaTile: {
    width: '30%',
    flexGrow: 1,
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    padding: theme.spacing.sm,
    gap: 2,
  },
  areaName: { fontSize: 11, fontWeight: '700', color: theme.colors.primary },
  areaCount: { fontSize: 13, fontWeight: '700', color: theme.colors.textPrimary },
  dialogContent: { gap: theme.spacing.sm, paddingVertical: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  scrollArea: { maxHeight: 360, paddingHorizontal: 0 },
  subHeader: { fontSize: 12, fontWeight: '700', color: theme.colors.primary, textTransform: 'uppercase' },
  itemBox: { backgroundColor: theme.colors.background, padding: 8, borderRadius: theme.radius.sm, gap: 2 },
  itemTitle: { fontSize: 13, fontWeight: '600', color: theme.colors.textPrimary },
});
