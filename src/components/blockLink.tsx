'use client'

import React, { useEffect, useState, useCallback } from 'react';
import { useField } from '@payloadcms/ui';
import { Button } from '@payloadcms/ui';

// Main IframelyWatcher component
export const IframelyWatcher = () => {
  // Get references to all the fields we need to work with
  const linkURLField = useField({ path: 'linkURL' });
  const linkOutputField = useField({ path: 'linkOutput' });
  const linkTitleField = useField({ path: 'linkTitle' });
  const linkAuthorField = useField({ path: 'linkAuthor' });
  const linkDescField = useField({ path: 'linkDesc' });
  const linkPubdateField = useField({ path: 'linkPubdate' });
  const linkSiteField = useField({ path: 'linkSite' });
  const linkImageField = useField({ path: 'linkImg' });
  const linkPaywallField = useField({ path: 'linkPaywall' });

  const [lastFetchedUrl, setLastFetchedUrl] = useState('');
  const url = linkURLField?.value as string | undefined;
  const [isLoading, setIsLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [status, setStatus] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [successfulCompletion, setSuccessfulCompletion] = useState(false);

  // Check if this is an edit by looking for existing data
  const [isEditMode, setIsEditMode] = useState(false);
  
  // Determine if we're in edit mode when component mounts
  useEffect(() => {
    // If we already have a URL and output data, we're likely in edit mode
    if (linkURLField?.value && linkOutputField?.value) {
      setIsEditMode(true);
      setSuccessfulCompletion(true); // Hide messages in edit mode
    }
  }, []);
  
  // Fetch the global settings when the component mounts
  useEffect(() => {
    const fetchGlobalSettings = async () => {
      try {
        // Updated API endpoint to use the new global slug
        const response = await fetch('/api/globals/externalAPI');
        if (!response.ok) throw new Error('Failed to fetch global settings');
        
        const globalSettings = await response.json();
        
        // Check if the API key exists in the settings
        if (globalSettings?.apiSettings?.iframely_api) {
          setApiKey(globalSettings.apiSettings.iframely_api);
        } else {
          // Only show the API key error in new document mode
          if (!isEditMode) {
            setStatus('API key not configured in settings');
          }
        }
      } catch (error) {
        if (!isEditMode) {
          setStatus('Failed to load API settings');
        }
      }
    };

    fetchGlobalSettings();
  }, [isEditMode]);

  // Reset messages when URL changes, but only in new document mode
  useEffect(() => {
    if (url !== lastFetchedUrl && !isEditMode) {
      setSuccessfulCompletion(false);
    }
  }, [url, lastFetchedUrl, isEditMode]);

  // Function to clean an image URL by removing everything after file extension
const cleanImageUrl = (url: string): string => {
  try {
    const extensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp', '.tiff', '.tif'];
    
    // Check if this appears to be a proxy or transformation URL
    // These often have the actual image URL embedded and need query params
    const isProxyUrl = url.includes('/v3/image/') || 
                       url.includes('images.ft.com') ||
                       url.includes('%2F') || // URL-encoded slashes indicate nested URL
                       url.includes('cloudfront.net') ||
                       url.includes('/resizer/') || // Reuters uses /resizer/ URLs
                       url.includes('?auth='); // Auth params should be preserved
    
    // For proxy URLs, keep the query parameters as they're often required
    if (isProxyUrl) {
      return url;
    }
    
    // For regular URLs, clean them as before
    const positions = extensions
      .map(ext => ({ ext, pos: url.toLowerCase().indexOf(ext) }))
      .filter(item => item.pos !== -1);
    
    if (positions.length > 0) {
      const earliestPos = positions.reduce((min, current) => 
        current.pos < min.pos ? current : min
      );
      return url.substring(0, earliestPos.pos + earliestPos.ext.length);
    }
    return url;
  } catch (error) {
    return url;
  }
};

  // Function to check if site is a paywall site
  const isPaywallSite = (siteName: string): boolean => {
    if (!siteName) return false;
    
    // Array of paywall sites to check (case insensitive)
    const paywallSites = [
      'the new york times', 
      'nytimes', 
      'bloomberg.com', 
      'bloomberg', 
      'the information', 
      'wsj', 
      'wall street journal'
    ];
    
    // Check if any paywall site name is included in the site name
    return paywallSites.some(site => 
      siteName.toLowerCase().includes(site.toLowerCase())
    );
  };

  // Function to sanitize text for HTTP usage
  const sanitizeText = (text: string): string => {
    if (!text) return '';
    // Replace curly quotes and other problematic characters with standard ASCII equivalents
    return text
      .replace(/[\u2018\u2019]/g, "'") // Replace curly single quotes
      .replace(/[\u201C\u201D]/g, '"') // Replace curly double quotes
      .replace(/[\u2013\u2014]/g, '-') // Replace em and en dashes
      .replace(/[^\x00-\x7F]/g, '') // Remove any other non-ASCII characters
      .trim();
  };

  // Function to handle image upload with better error handling
  const handleImageUpload = async (imageUrl: string, altText: string): Promise<void> => {
    if (!imageUrl || !linkImageField?.setValue) return;
    
    try {
      // Fetch the image with proper headers and error handling
      const response = await fetch(imageUrl, {
        method: 'GET',
        headers: {
          'Accept': 'image/*',
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
      }
      
      // Check if we actually got image data
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.startsWith('image/')) {
        throw new Error(`Invalid content type: ${contentType}. Expected image data.`);
      }
      
      // Get the image blob and create a file
      const blob = await response.blob();
      
      // Verify the blob has content
      if (blob.size === 0) {
        throw new Error('Downloaded image has zero size');
      }
      
      // Generate filename from publication date
      let filename = 'image.jpg';
      const pubDate = linkPubdateField?.value as string | undefined;
      
      if (pubDate) {
        try {
          const date = new Date(pubDate);
          if (!isNaN(date.getTime())) {
            // Format: link-YYYYMMDD-HHMMSS
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            const seconds = String(date.getSeconds()).padStart(2, '0');
            
            // Get file extension from blob type
            let extension = 'jpg';
            if (blob.type) {
              const mimeExtMap: { [key: string]: string } = {
                'image/jpeg': 'jpg',
                'image/png': 'png',
                'image/gif': 'gif',
                'image/webp': 'webp',
                'image/svg+xml': 'svg'
              };
              extension = mimeExtMap[blob.type] || 'jpg';
            }
            
            filename = `link-${year}${month}${day}-${hours}${minutes}${seconds}.${extension}`;
          }
        } catch (e) {
          // If date parsing fails, fallback to blob type
          const extension = blob.type ? blob.type.split('/')[1] : 'jpg';
          filename = `image.${extension}`;
        }
      } else {
        // If no publication date, use blob type for extension
        const extension = blob.type ? blob.type.split('/')[1] : 'jpg';
        filename = `image.${extension}`;
      }
      
      const fileType = blob.type || 'image/jpeg';
      const file = new File([blob], filename, { type: fileType });
      
      // Create form data
      const formData = new FormData();
      formData.append('file', file);
      
      // Ensure we have a meaningful alt text - use article title or fallback
      const rawAltText = altText || 'Image from article';
      const finalAltText = sanitizeText(rawAltText);
      
      // Try multiple formats to ensure alt text is saved
      // Standard format
      formData.append('alt', finalAltText);
      
      // Alternative formats that Payload CMS might expect
      formData.append('altText', finalAltText);
      formData.append('alt_text', finalAltText);
      
      // Also try with metadata field that some CMS systems use
      const metadata = JSON.stringify({ alt: finalAltText });
      formData.append('metadata', metadata);
      
      // Upload to Payload CMS
      const uploadResponse = await fetch('/api/media', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      
      // Parse response
      const responseText = await uploadResponse.text();
      let responseData: any;
      
      try {
        if (responseText) {
          responseData = JSON.parse(responseText);
        }
      } catch (e) {
        // Silently handle the error - could add error handling here if needed
      }
      
      // Check if upload was successful
      if (!uploadResponse.ok) {
        throw new Error(`Upload failed: ${uploadResponse.status}`);
      }
      
      // Try to find ID in response
      let mediaId: string | null = null;
      
      if (responseData) {
        if (responseData.id) {
          mediaId = responseData.id;
        } else if (responseData.doc && responseData.doc.id) {
          mediaId = responseData.doc.id;
        } else if (responseData.document && responseData.document.id) {
          mediaId = responseData.document.id;
        }
        
        if (mediaId) {
          // Set the image field with the uploaded media ID
          linkImageField.setValue(mediaId);
          
          // After upload, try to update the media document with alt text
          try {
            // Make a PATCH request to update the alt text field directly
            const updateResponse = await fetch(`/api/media/${mediaId}`, {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
              },
              body: JSON.stringify({ 
                alt: finalAltText,
                // Try alternative field names as well
                altText: finalAltText,
                alt_text: finalAltText 
              }),
              credentials: 'include',
            });
            
            // Silently handle the response
          } catch (updateError) {
            // Silently handle the error - could add error handling here if needed
          }
          
          // Clear image URL and mark as complete
          setImageUrl('');
          setStatus('');
          setSuccessfulCompletion(true);
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to upload image';
      console.error('Image upload error:', errorMessage);
      setStatus(`Image upload failed: ${errorMessage}. Metadata loaded successfully.`);
      // Even if image upload fails, mark as complete so user can proceed
      setSuccessfulCompletion(true);
    }
  };

  // Extract thumbnail from data with new prioritization logic
  const extractBestThumbnail = (data: any): string | null => {
    try {
      // Check if thumbnail array exists
      if (data.links?.thumbnail && data.links.thumbnail.length > 0) {
        // First, look for thumbnails that have both 'twitter' and 'thumbnail' in rel array
        const twitterAndThumbnail = data.links.thumbnail.find(
          (thumb: any) => 
            Array.isArray(thumb.rel) && 
            thumb.rel.includes('twitter') && 
            thumb.rel.includes('thumbnail')
        );
        
        if (twitterAndThumbnail) {
          return twitterAndThumbnail.href;
        }
        
        // If no thumbnail has both, then look for any with just 'twitter'
        const twitterOnly = data.links.thumbnail.find(
          (thumb: any) => 
            Array.isArray(thumb.rel) && 
            thumb.rel.includes('twitter')
        );
        
        if (twitterOnly) {
          return twitterOnly.href;
        }
        
        // Fallback to the original size-based sorting for other thumbnails
        const sortedThumbnails = [...data.links.thumbnail].sort((a, b) => {
          const aSize = (a.media?.width || 0) * (a.media?.height || 0);
          const bSize = (b.media?.width || 0) * (b.media?.height || 0);
          return bSize - aSize;
        });
        return sortedThumbnails[0].href;
      }
      
      // The rest of the fallback logic remains the same
      const imageTypes = ['icon', 'image', 'logo'];
      for (const type of imageTypes) {
        if (data.links?.[type] && data.links[type].length > 0) {
          return data.links[type][0].href;
        }
      }
      
      if (data.meta?.image) return data.meta.image;
      return null;
    } catch (error) {
      return null;
    }
  };

  // Get the best alt text from metadata
  const extractBestAltText = (data: any): string => {
    try {
      // Try different sources for alt text in preferred order
      if (data.meta?.title) return sanitizeText(data.meta.title);
      
      if (data.meta?.description) {
        // Keep description as alt text short
        const desc = data.meta.description;
        const shortDesc = desc.length > 100 ? desc.substring(0, 97) + '...' : desc;
        return sanitizeText(shortDesc);
      }
      
      if (data.meta?.site) return sanitizeText(`Image from ${data.meta.site}`);
      if (data.meta?.publisher) return sanitizeText(`Image from ${data.meta.publisher}`);
      
      return 'Image from article';
    } catch (error) {
      return 'Image from article';
    }
  };

  // Fetch data from Microlink as fallback
  const fetchMicrolinkData = async (overwriteExisting: boolean = false): Promise<void> => {
    if (!url || typeof url !== 'string' || !linkOutputField?.setValue) return;

    setIsLoading(true);
    setImageUrl('');
    setImageAlt('');
    setStatus('Using backup provider...');
    setSuccessfulCompletion(false);

    try {
      // Use Microlink API with full metadata extraction parameters
      const microlinkUrl = `https://api.microlink.io/?url=${encodeURIComponent(url)}&palette=true&audio=true&video=true&iframe=true`;
      const response = await fetch(microlinkUrl);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch from Microlink: ${response.status} - ${errorText}`);
      }

      const result = await response.json();
      
      if (result.status !== 'success' || !result.data) {
        throw new Error(`Microlink error: ${result.message || 'No data returned'}`);
      }

      const data = result.data;
      setLastFetchedUrl(url);

      // Helper function to set field value
      const safeSetValue = (field: any, value: string): void => {
        if (field?.setValue && (overwriteExisting || !field.value)) {
          field.setValue(value);
        }
      };

      // Map Microlink data structure to our fields
      // Microlink puts everything directly under data, not data.meta
      console.log('=== SETTING FIELD VALUES ===');
      if (data.title) {
        console.log('Setting title:', data.title);
        safeSetValue(linkTitleField, data.title);
      }
      if (data.author) {
        console.log('Setting author:', data.author);
        safeSetValue(linkAuthorField, data.author);
      }
      if (data.description) {
        console.log('Setting description:', data.description);
        safeSetValue(linkDescField, data.description);
      }
      if (data.date) {
        console.log('Setting date:', data.date);
        safeSetValue(linkPubdateField, data.date);
      }
      
      let siteName = '';
      if (data.publisher) {
        siteName = data.publisher;
        console.log('Setting publisher:', data.publisher);
        safeSetValue(linkSiteField, data.publisher);
      }
      console.log('=== END SETTING FIELD VALUES ===');
      
      // Check if site is a paywall site
      if (linkPaywallField?.setValue && siteName) {
        const needsPaywall = isPaywallSite(siteName);
        linkPaywallField.setValue(needsPaywall);
      }

      // Handle image from Microlink
      // Microlink returns image data at data.image.url (not data.meta.image)
      if (data.image?.url) {
        // Use allOrigins CORS proxy for Microlink images since they often have CORS restrictions
        const proxiedImageUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(data.image.url)}`;
        setImageUrl(proxiedImageUrl);
        
        // Use title as alt text, fallback to description
        const altText = data.title || data.description || 'Image from article';
        setImageAlt(sanitizeText(altText));
      } else {
        setSuccessfulCompletion(true);
      }
    } catch (error) {
      setStatus(`Error with backup provider: ${error instanceof Error ? error.message : 'Failed to fetch data'}`);
      setSuccessfulCompletion(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch data from iframely
  const fetchIframelyData = async (overwriteExisting: boolean = false): Promise<void> => {
    if (!url || typeof url !== 'string' || !linkOutputField?.setValue) return;

    // Check if API key is available
    if (!apiKey) {
      setStatus('Iframely API key not configured in settings');
      return;
    }

    setIsLoading(true);
    setImageUrl('');
    setImageAlt('');
    setStatus('');
    setSuccessfulCompletion(false);

    try {
      // Updated to use the API key from global settings
      const response = await fetch(`https://iframe.ly/api/iframely?url=${encodeURIComponent(url)}&api_key=${apiKey}`);
      
      // If we get a 403 error, fall back to Microlink
      if (response.status === 403) {
        setStatus('Primary provider blocked, switching to backup...');
        await fetchMicrolinkData(overwriteExisting);
        return;
      }
      
      if (!response.ok) throw new Error(`Failed to fetch from iframely: ${response.status}`);

      const data = await response.json();
      // Don't store the JSON output
      setLastFetchedUrl(url);

      // Helper function to set field value
      const safeSetValue = (field: any, value: string): void => {
        if (field?.setValue && (overwriteExisting || !field.value)) {
          field.setValue(value);
        }
      };

      // Set metadata fields
      if (data.meta?.title) safeSetValue(linkTitleField, data.meta.title);
      if (data.meta?.author) safeSetValue(linkAuthorField, data.meta.author);
      if (data.meta?.description) safeSetValue(linkDescField, data.meta.description);
      
      if (data.meta?.date) {
        safeSetValue(linkPubdateField, data.meta.date);
      } else if (data.meta?.pubdate) {
        safeSetValue(linkPubdateField, data.meta.pubdate);
      }
      
      let siteName = '';
      if (data.meta?.site) {
        siteName = data.meta.site;
        safeSetValue(linkSiteField, data.meta.site);
      } else if (data.meta?.publisher) {
        siteName = data.meta.publisher;
        safeSetValue(linkSiteField, data.meta.publisher);
      }
      
      // Check if site is a paywall site and set the checkbox accordingly
      if (linkPaywallField?.setValue && siteName) {
        const needsPaywall = isPaywallSite(siteName);
        linkPaywallField.setValue(needsPaywall);
      }

      // Extract and process image
      const thumbnailUrl = extractBestThumbnail(data);
      if (thumbnailUrl) {
        const cleanedUrl = cleanImageUrl(thumbnailUrl);
        // Use allOrigins CORS proxy to handle cross-origin requests
        const proxiedImageUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(cleanedUrl)}`;
        setImageUrl(proxiedImageUrl);
        
        // Get the best alt text from metadata
        const altText = extractBestAltText(data);
        setImageAlt(altText);
      } else {
        // If no image found, mark as successfully completed
        setSuccessfulCompletion(true);
      }
    } catch (error) {
      setStatus(`Error: ${error instanceof Error ? error.message : 'Failed to fetch data'}`);
      setSuccessfulCompletion(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-fetch when URL changes, but only in new document mode
  useEffect(() => {
    // Only auto-fetch for new documents or if explicitly changing URL in edit mode
    if (url && url !== lastFetchedUrl && !isEditMode) {
      fetchIframelyData(false);
    }
  }, [url, isEditMode]);

  // Auto-upload when image URL is available and publication date is set
  useEffect(() => {
    // Wait for both image data and publication date before uploading
    const pubDate = linkPubdateField?.value as string | undefined;
    
    if (imageUrl && imageAlt && !linkImageField?.value && pubDate) {
      handleImageUpload(imageUrl, imageAlt);
    } else if (!imageUrl && !isLoading && lastFetchedUrl && url === lastFetchedUrl) {
      // If we have fetched data but there's no image to upload, mark as complete
      setSuccessfulCompletion(true);
    }
  }, [imageUrl, imageAlt, isLoading, lastFetchedUrl, url, linkPubdateField?.value]);

  return (
    <>
      {/* Only show messages if we're not in successful completion state and not in edit mode */}
      {!successfulCompletion && !isEditMode && (
        <>
          {/* Show loading message only while loading */}
          {isLoading && (
            <div style={{ marginTop: '5px', fontSize: '11px', color: '#666' }}>
              Loading metadata...
            </div>
          )}
          
          {/* Show image message only while image is being processed */}
          {imageUrl && !isLoading && (
            <div style={{ marginTop: '5px', fontSize: '11px', color: '#666' }}>
              Image detected and uploading automatically.
            </div>
          )}
          
          {/* Show status message when there's a status */}
          {status && (
            <div style={{ marginTop: '5px', fontSize: '11px', color: '#666' }}>
              {status}
            </div>
          )}
        </>
      )}
      
      {/* Only show API key warning if missing and not in edit mode */}
      {!apiKey && !isEditMode && (
        <div style={{ marginTop: '5px', fontSize: '11px', color: '#c00' }}>
          Iframely API key not configured in settings. Please add it in the External API Settings under API Settings.
        </div>
      )}
    </>
  );
};

// Block Link Controls component
export const BlockLinkControls = () => {
  // Get references to all the fields we need to work with
  const linkURLField = useField({ path: 'linkURL' });
  const linkOutputField = useField({ path: 'linkOutput' });
  const linkTitleField = useField({ path: 'linkTitle' });
  const linkAuthorField = useField({ path: 'linkAuthor' });
  const linkDescField = useField({ path: 'linkDesc' });
  const linkPubdateField = useField({ path: 'linkPubdate' });
  const linkSiteField = useField({ path: 'linkSite' });
  const linkPaywallField = useField({ path: 'linkPaywall' });
  const linkImgField = useField({ path: 'linkImg' });
  
  // We'll use the window.location to determine the base URL
  const baseURL = window.location.origin;
  
  // Function to clear all fields
  const linkclearAllFields = async () => {
    // Store the current image ID if it exists for later deletion
    const imageId = linkImgField?.value;
    
    // Clear all field values
    if (linkURLField?.setValue) linkURLField.setValue('');
    if (linkOutputField?.setValue) linkOutputField.setValue('');
    if (linkTitleField?.setValue) linkTitleField.setValue('');
    if (linkAuthorField?.setValue) linkAuthorField.setValue('');
    if (linkDescField?.setValue) linkDescField.setValue('');
    if (linkPubdateField?.setValue) linkPubdateField.setValue('');
    if (linkSiteField?.setValue) linkSiteField.setValue('');
    if (linkPaywallField?.setValue) linkPaywallField.setValue(false);
    if (linkImgField?.setValue) linkImgField.setValue(null);
    
    // If there was an image, try to delete it
    if (imageId) {
      try {
        // Delete the image from the media collection
        const response = await fetch(`${baseURL}/api/media/${imageId}`, {
          method: 'DELETE',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        if (!response.ok) {
          // Silently handle the error - could add error handling here if needed
        }
      } catch (error) {
        // Silently handle the error - could add error handling here if needed
      }
    }
  };
  
  // Function to find and click the remove button for this block
const linkdeleteBlock = useCallback(async () => {
  try {
    // First handle media deletion
    const imageId = linkImgField?.value;
    
    if (imageId) {
      try {
        const response = await fetch(`${baseURL}/api/media/${imageId}`, {
          method: 'DELETE',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        if (response.ok) {
          // Silently handle success
        } else {
          // Silently handle the error - could add error handling here if needed
          const errorText = await response.text();
        }
      } catch (error) {
        // Silently handle the error - could add error handling here if needed
      }
    }
    
    // Enhanced function to find the remove button
    const findRemoveButton = (): HTMLButtonElement | null => {
      // SIMPLEST APPROACH: Just find the LexicalEditorTheme__block__removeButton
      // This is clearly the button we want based on the debug output
      const lexicalRemoveButton = document.querySelector('button.LexicalEditorTheme__block__removeButton') as HTMLButtonElement;
      
      if (lexicalRemoveButton) {
        return lexicalRemoveButton;
      }
      
      // Fallback: Find all X icons and look for the one with LexicalEditorTheme in class
      const allXIcons = document.querySelectorAll('svg.icon--x');
      
      for (let i = 0; i < allXIcons.length; i++) {
        const icon = allXIcons[i];
        const button = icon.closest('button') as HTMLButtonElement;
        
        if (button) {
          // Check if this button has the Lexical theme class
          if (button.className.includes('LexicalEditorTheme__block__removeButton')) {
            return button;
          }
        }
      }
      
      return null;
    };
    
    const removeButton = findRemoveButton();
    
    if (removeButton) {
      // Use try/catch to handle potential click issues
      try {
        removeButton.click();
      } catch (clickError) {
        // Try dispatching a click event as a fallback
        const clickEvent = new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          view: window
        });
        removeButton.dispatchEvent(clickEvent);
      }
    } else {
      // If we can't find the button, show alert
      alert('Could not find the remove button. Please check the browser console for debug information, then use the standard remove button at the top of the block (with X icon).');
    }
  } catch (error) {
    alert('An error occurred while trying to delete the block. Please use the standard remove button.');
  }
}, [linkImgField, baseURL]);
  
  // Render buttons
  return (
    <div className='field-type btn-contain'>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={linkclearAllFields}
        className="btn-first"
      >
        Reset
      </Button>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={linkdeleteBlock}
      >
        Delete Block
      </Button>
    </div>
  );
};

// Default export for backwards compatibility
export default IframelyWatcher;