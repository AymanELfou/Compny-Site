import { useState, useEffect, useCallback } from 'react';
import api from '../lib/api';
import type { Project } from '../types/admin';

const LEGACY_STORAGE_KEY = 'jbr_custom_projects';

function extractApiError(err: any, fallback: string): string {
  const errors = err?.response?.data?.errors;
  if (errors && typeof errors === 'object') {
    const firstKey = Object.keys(errors)[0];
    if (firstKey && Array.isArray(errors[firstKey]) && errors[firstKey][0]) {
      return errors[firstKey][0];
    }
  }
  return err?.response?.data?.message || err?.message || fallback;
}

export function useProjects(autoFetch = true) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Clear legacy browser-only projects cache so all browsers stay synced with server DB
  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // ignore storage access issues
    }
  }, []);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/projects');
      const list: Project[] = Array.isArray(response.data) ? response.data : response.data?.data || [];
      setProjects(list);
    } catch (err: any) {
      setError(extractApiError(err, 'Failed to load projects from server.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const createProject = useCallback(async (projectData: Partial<Project>): Promise<Project> => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post('/projects', projectData);
      const created: Project = response.data?.data || response.data;
      setProjects((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
      window.dispatchEvent(new CustomEvent('projects_updated'));
      return created;
    } catch (err: any) {
      const msg = extractApiError(err, 'Failed to save project to server.');
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateProject = useCallback(async (id: number, projectData: Partial<Project>): Promise<Project> => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put(`/projects/${id}`, projectData);
      const updated: Project = response.data?.data || response.data;
      setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
      window.dispatchEvent(new CustomEvent('projects_updated'));
      return updated;
    } catch (err: any) {
      const msg = extractApiError(err, 'Failed to update project on server.');
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteProject = useCallback(async (id: number): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/projects/${id}`);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      window.dispatchEvent(new CustomEvent('projects_updated'));
      return true;
    } catch (err: any) {
      const msg = extractApiError(err, 'Failed to delete project from server.');
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (autoFetch) {
      fetchProjects();
    }
  }, [autoFetch, fetchProjects]);

  return {
    projects,
    loading,
    error,
    fetchProjects,
    createProject,
    updateProject,
    deleteProject,
  };
}
