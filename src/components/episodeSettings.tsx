'use client'

import React, { useState, useEffect } from 'react';
import { useField } from '@payloadcms/ui';
import { Button } from '@payloadcms/ui';

// Utility functions
const formatDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const getMp3Duration = (url: string): Promise<number> => {
  return new Promise((resolve, reject) => {
    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    
    const handleLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration) && isFinite(audio.duration)) {
        resolve(audio.duration);
      } else {
        reject(new Error('Could not determine audio duration'));
      }
      cleanup();
    };
    
    const handleError = () => {
      reject(new Error('Failed to load audio file'));
      cleanup();
    };
    
    const cleanup = () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('error', handleError);
      audio.src = '';
    };
    
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('error', handleError);
    
    audio.src = url;
    audio.load();
    
    setTimeout(() => {
      cleanup();
      reject(new Error('Request timeout'));
    }, 30000);
  });
};

const getFileSize = async (url: string): Promise<number> => {
  const response = await fetch(url, { method: 'HEAD', mode: 'cors' });
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  
  const contentLength = response.headers.get('content-length');
  if (!contentLength) {
    throw new Error('Content-Length header not found');
  }
  
  return parseInt(contentLength, 10);
};

// Custom hook for fetching MP3 metadata
const useMp3Metadata = (url: string) => {
  const [metadata, setMetadata] = useState<{
    duration: string | null;
    fileSize: number | null;
    loading: boolean;
    error: string | null;
  }>({
    duration: null,
    fileSize: null,
    loading: false,
    error: null
  });

  const fetchMetadata = React.useCallback(async () => {
    if (!url?.trim()) {
      setMetadata({ duration: null, fileSize: null, loading: false, error: null });
      return;
    }

    setMetadata(prev => ({ ...prev, loading: true, error: null }));

    try {
      const [duration, fileSize] = await Promise.all([
        getMp3Duration(url),
        getFileSize(url)
      ]);

      setMetadata({
        duration: formatDuration(duration),
        fileSize: fileSize,
        loading: false,
        error: null
      });
    } catch (error) {
      setMetadata({
        duration: null,
        fileSize: null,
        loading: false,
        error: error instanceof Error ? error.message : 'An unknown error occurred'
      });
    }
  }, [url]);

  return { ...metadata, fetchMetadata };
};

// MP3 Metadata Fetcher Component
export const Mp3MetadataFetcher = ({ path, value }: { path?: string, value?: unknown }) => {
  const [blockPath, setBlockPath] = useState('');
  
  useEffect(() => {
    if (path) {
      const pathParts = path.split('.');
      if (pathParts.length > 1) {
        setBlockPath(pathParts.slice(0, -1).join('.') + '.');
      }
    }
  }, [path]);
  
  let externalURL: unknown = null;
  let durationField: { value: unknown; setValue: (val: unknown) => void } | null = null;
  let fileSizeField: { value: unknown; setValue: (val: unknown) => void } | null = null;
  
  // Try to get external URL field
  try {
    const externalURLField1 = useField({ path: `${blockPath}externalURL` });
    if (externalURLField1.value !== undefined) {
      externalURL = externalURLField1.value;
    }
  } catch (e) {
    try {
      const externalURLField2 = useField({ path: 'externalURL' });
      if (externalURLField2.value !== undefined) {
        externalURL = externalURLField2.value;
      }
    } catch (e) {
      // Silent fail
    }
  }
  
  // Try to get duration and file size fields
  try {
    durationField = useField({ path: `${blockPath}duration` });
    fileSizeField = useField({ path: `${blockPath}file_size` });
  } catch (e) {
    try {
      durationField = useField({ path: 'duration' });
      fileSizeField = useField({ path: 'file_size' });
    } catch (e2) {
      // Silent fail
    }
  }
  
  const urlString = typeof externalURL === 'string' ? externalURL : '';
  
  const { 
    duration: fetchedDuration, 
    fileSize: fetchedFileSize, 
    loading, 
    error, 
    fetchMetadata 
  } = useMp3Metadata(urlString);

  // Auto-fetch metadata when URL changes
  useEffect(() => {
    if (urlString?.trim()) {
      const isDurationEmpty = !durationField?.value || durationField.value === '';
      const isFileSizeEmpty = !fileSizeField?.value || fileSizeField.value === '';
      
      if (isDurationEmpty && isFileSizeEmpty) {
        fetchMetadata();
      }
    }
  }, [urlString, fetchMetadata]);

  // Auto-populate fields when metadata is fetched
  useEffect(() => {
    if (fetchedDuration && fetchedFileSize && durationField && fileSizeField) {
      durationField.setValue(fetchedDuration);
      fileSizeField.setValue(fetchedFileSize.toString());
    }
  }, [fetchedDuration, fetchedFileSize, durationField, fileSizeField]);

  if (!urlString || !loading) return null;

  return (
    <div style={{ 
      margin: '10px 0', 
      padding: '10px', 
      backgroundColor: '#e3f2fd',
      border: '1px solid #90caf9',
      borderRadius: '4px',
      color: '#1565c0',
      fontSize: '14px'
    }}>
      🔄 Fetching MP3 metadata...
    </div>
  );
};

// Reset Video Component
export const ResetVideo = () => {
  const fields = {
    episodeHost: useField({ path: 'episodeSettings.0.episode_host_type' }),
    externalURL: useField({ path: 'episodeSettings.0.externalURL' }),
    duration: useField({ path: 'episodeSettings.0.duration' }),
    fileSize: useField({ path: 'episodeSettings.0.file_size' }),
    episode: useField({ path: 'episodeSettings.0.episode_audio' }),
    explicit: useField({ path: 'episodeSettings.0.episode_explicit' }),
    cover: useField({ path: 'episodeSettings.0.episode_cover_image' }),
    synopsis: useField({ path: 'episodeSettings.0.episode_synopsis' })
  };

  const baseURL = window.location.origin;

  const deleteMediaItem = async (mediaId: unknown) => {
    if (!mediaId) return;
    
    try {
      const response = await fetch(`${baseURL}/api/media/${mediaId}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (!response.ok) {
        console.error('Failed to delete media item');
      }
    } catch (error) {
      console.error('Error deleting media item:', error);
    }
  };

  const clearVideoFields = async () => {
    const episode = fields.episode?.value;
    const cover = fields.cover?.value;
    
    // Clear all field values
    Object.entries(fields).forEach(([key, field]) => {
      if (field?.setValue) {
        const clearValue = key === 'externalURL' || key === 'duration' || key === 'fileSize' || key === 'synopsis' ? '' : null;
        field.setValue(clearValue);
      }
    });

    // Delete media items
    await Promise.all([
      deleteMediaItem(episode),
      deleteMediaItem(cover)
    ]);
  };

  return (
    <div className='field-type btn-contain'>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={clearVideoFields}
        className="btn-first"
      >
        Reset
      </Button>
    </div>
  );
};

// Default export for backward compatibility
export default Mp3MetadataFetcher;