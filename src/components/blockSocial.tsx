'use client'

import React, { useState, useEffect } from 'react';
import { useField, Button } from '@payloadcms/ui';
import { useDocumentInfo } from '@payloadcms/ui';

// Base hook for common functionality
const useSocialOEmbed = (
  platform: string,
  urlPath: string,
  fieldPaths: Record<string, string>,
  validateURL: (url: string) => boolean,
  extractData: (data: any) => Record<string, string>,
  transformURL?: (url: string) => string  // Add optional transformer
) => {
  const [apiKey, setApiKey] = useState<string>('');
  const [isReady, setIsReady] = useState<boolean>(false);
  const [initLoading, setInitLoading] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [success, setSuccess] = useState<boolean>(false);
  const [lastProcessedURL, setLastProcessedURL] = useState<string>('');

  // Get field values and setters
  const { value: url, setValue: setUrl } = useField<string>({ path: urlPath });
  const fields = Object.keys(fieldPaths).reduce((acc, key) => {
    const { value, setValue } = useField<string>({ path: fieldPaths[key] });
    acc[key] = { value, setValue };
    return acc;
  }, {} as Record<string, { value: string; setValue: (val: string) => void }>);

  // Fetch API key
  useEffect(() => {
    const fetchApiKey = async () => {
      try {
        setInitLoading(true);
        setErrorMessage('');
        const response = await fetch('/api/globals/externalAPI', {
          credentials: 'include',
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data?.apiSettings?.iframely_api) {
            setApiKey(data.apiSettings.iframely_api);
            setIsReady(true);
          } else {
            setErrorMessage('API key not found in settings');
          }
        } else {
          setErrorMessage('Failed to fetch API settings');
        }
      } catch (error) {
        setErrorMessage('Error fetching API key');
      } finally {
        setInitLoading(false);
      }
    };
    
    fetchApiKey();
  }, []);

  // Process URL
  useEffect(() => {
    if (!url || !apiKey || !isReady) return;
    if (url === lastProcessedURL) return;
    
    // Check if fields are already populated
    const hasExistingData = Object.values(fields).some(field => field.value);
    if (hasExistingData) {
      setLastProcessedURL(url);
      return;
    }

    if (!validateURL(url)) {
      setErrorMessage(`Please enter a valid ${platform} URL`);
      return;
    }

    const processURL = async () => {
      try {
        if (!url || url !== (document.querySelector(`[name="${urlPath}"]`) as HTMLInputElement)?.value) {
          return;
        }

        setLoading(true);
        setErrorMessage('');
        setSuccess(false);

        const currentURL = url;
        
        // Transform URL only for API call, don't modify the stored value
        const urlForAPI = transformURL ? transformURL(currentURL) : currentURL;
        
        const storageKey = `processed_${urlForAPI.replace(/[^a-z0-9]/gi, '_')}`;
        
        if (window.sessionStorage?.getItem(storageKey)) {
          return;
        }

        const encodedURL = encodeURIComponent(urlForAPI);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        const response = await fetch(`https://iframe.ly/api/oembed?url=${encodedURL}&api_key=${apiKey}`, {
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (!response.ok) {
          setErrorMessage(`${response.status} ${response.statusText}`);
          return;
        }

        const data = await response.json();

        const extractedData = extractData(data);

        // Check if we extracted any meaningful content
        const hasAnyContent = Object.values(extractedData).some(value => value && value.trim() !== '');

        if (!hasAnyContent) {
          setErrorMessage('No post content found in response');
          return;
        }
        
        // Set field values
        Object.keys(extractedData).forEach(key => {
          if (fields[key] && extractedData[key]) {
            fields[key].setValue(extractedData[key]);
          }
        });

        setLastProcessedURL(currentURL);
        
        if (window.sessionStorage) {
          window.sessionStorage.setItem(storageKey, 'true');
        }

        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);

      } catch (err) {
        setErrorMessage(`Error processing ${platform} post data`);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(processURL, 500);
    return () => clearTimeout(timer);
  }, [url, apiKey, isReady, lastProcessedURL, ...Object.values(fields).map(f => f.value)]);

  return { loading, errorMessage, success, platform };
};

// Individual platform components
export const BlueskyOEmbed: React.FC = () => {
  const { loading, errorMessage, success, platform } = useSocialOEmbed(
    'Bluesky',
    'BlueskyURL',
    {
      user: 'BlueskyUser',
      author: 'BlueskyAuthor', 
      message: 'BlueskyMessage',
      pubDate: 'BlueskyPubDate',
      blockquote: 'BlueskyBlockquote'
    },
    (url) => url.includes('bsky.app'),
    (data) => {
      let username = '';
      if (data.author) {
        const usernameMatch = data.author.match(/@([A-Za-z0-9_.-]+)/);
        if (usernameMatch?.[1]) username = usernameMatch[1];
      }

      let pubDate = '';
      if (data.html) {
        const dateMatch = data.html.match(/(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)/);
        if (dateMatch?.[1]) {
          const date = new Date(dateMatch[1]);
          pubDate = date.toLocaleString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric',
            hour: '2-digit', minute: '2-digit'
          });
        }
      }

      let authorName = data.author || '';
      if (authorName) {
        authorName = authorName.replace(/\s*\(@[^)]+\)/, '').trim();
      }

      // Extract only the opening blockquote tag (everything before the first >)
      let blockquote = '';
      if (data.html) {
        const blockquoteMatch = data.html.match(/(<blockquote[^>]*>)/);
        if (blockquoteMatch?.[1]) {
          blockquote = blockquoteMatch[1];
        }
      }

      return {
        user: username,
        author: authorName,
        message: data.description || '',
        pubDate,
        blockquote
      };
    }
  );

  return (
    <>
      {loading && <p style={{ color: 'var(--theme-text-500)' }}>Loading data from {platform}...</p>}
      {errorMessage && <p style={{ color: 'var(--theme-error-500)', marginBottom: '15px' }}>Error: {errorMessage}</p>}
      {success && <p style={{ marginTop: '15px', color: 'var(--theme-success-500)' }}>✓ {platform} post data successfully fetched and fields updated</p>}
    </>
  );
};

export const FacebookOEmbed: React.FC = () => {
  const { loading, errorMessage, success, platform } = useSocialOEmbed(
    'Facebook',
    'FacebookURL',
    {
      user: 'FacebookUser',
      message: 'FacebookMessage'
    },
    (url) => {
      // First check if it's a Facebook URL
      if (!url.includes('facebook.com')) return false;
      
      // Reject URLs with 'share/p'
      if (url.includes('share/p')) return false;
      
      // Require '/posts/' in the URL
      if (!url.includes('/posts/')) return false;
      
      return true;
    },
    (data) => {
      let authorUrl = data.author_url || '';
      if (authorUrl.startsWith('https://www.facebook.com/')) {
        authorUrl = authorUrl.replace('https://www.facebook.com/', '');
      }

      return {
        user: data.title || '',
        message: data.description || ''
      };
    },
    // URL transformer function - removes query parameters
    (url: string) => {
      // Remove everything after ? (including the ?)
      if (url.includes('?')) {
        return url.split('?')[0];
      }
      return url;
    }
  );

  return (
    <>
      {loading && <p style={{ color: 'var(--theme-text-500)' }}>Loading data from {platform}...</p>}
      {errorMessage && <p style={{ color: 'var(--theme-error-500)', marginBottom: '15px' }}>Error: {errorMessage}</p>}
      {success && <p style={{ marginTop: '15px', color: 'var(--theme-success-500)' }}>✓ {platform} post data successfully fetched and fields updated</p>}
    </>
  );
};

export const InstagramOEmbed: React.FC = () => {
  const { loading, errorMessage, success, platform } = useSocialOEmbed(
    'Instagram',
    'InstagramURL',
    {
      author: 'InstagramAuthor',
      message: 'InstagramMessage',
      pubDate: 'InstagramPubDate'
    },
    (url) => url.includes('instagram.com'),
    (data) => {
      let author = data.author || '';
      if (data.title) {
        const titleMatch = data.title.match(/^(.+?) on Instagram:/);
        if (titleMatch?.[1]) author = titleMatch[1];
      }

      let message = '';
      if (data.description) {
        const messageRegex = /: "([^"]+)"/;
        const messageMatch = data.description.match(messageRegex);
        
        if (messageMatch?.[1]) {
          message = messageMatch[1];
        } else {
          message = data.description.replace(/^\d+[KM]? likes, \d+ comments - [a-zA-Z0-9._]+ on [A-Za-z]+ \d+, \d{4}: /, '');
          message = message.replace(/^"(.+)"\.?$/, '$1').replace(/"/g, '');
        }
      } else if (data.title) {
        const titleMessageMatch = data.title.match(/Instagram: "([^"]+)"/);
        if (titleMessageMatch?.[1]) {
          message = titleMessageMatch[1];
        } else {
          const colonIndex = data.title.indexOf(': ');
          if (colonIndex !== -1) {
            message = data.title.substring(colonIndex + 2).replace(/"/g, '');
          }
        }
      }

      let pubDate = '';
      if (data.description) {
        const dateRegex = /on ([A-Za-z]+ \d+, \d{4}):/;
        const dateMatch = data.description.match(dateRegex);
        if (dateMatch?.[1]) pubDate = dateMatch[1];
      }

      return { author, message, pubDate };
    }
  );

  return (
    <>
      {loading && <p style={{ color: 'var(--theme-text-500)' }}>Loading data from {platform}...</p>}
      {errorMessage && <p style={{ color: 'var(--theme-error-500)', marginBottom: '15px' }}>Error: {errorMessage}</p>}
      {success && <p style={{ marginTop: '15px', color: 'var(--theme-success-500)' }}>✓ {platform} post data successfully fetched and fields updated</p>}
    </>
  );
};

export const LinkedinOEmbed: React.FC = () => {
  const { loading, errorMessage, success, platform } = useSocialOEmbed(
    'LinkedIn',
    'LinkedinURL',
    {
      message: 'LinkedinMessage',
      author: 'LinkedinAuthor'
    },
    (url) => {
      // Check if URL is valid LinkedIn URL or contains iframe
      if (!url.includes('linkedin.com')) {
        return false;
      }
      
      // Accept both iframe code and direct embed URLs
      if (url.includes('<iframe') || url.includes('embed')) {
        return true;
      }
      
      console.warn('LinkedIn URL must contain "embed" for proper oEmbed functionality');
      return false;
    },
    (data) => {
      let postMessage = data.description || '';
      if (postMessage.includes('|')) {
        postMessage = postMessage.split('|')[0].trim();
      }

      let authorName = '';
      if (data.title?.includes('|')) {
        const parts = data.title.split('|').map((part: string) => part.trim());
        if (parts.length > 1) {
          authorName = parts[1];
          if (authorName.toLowerCase().includes('comment')) {
            authorName = parts[1].split(/comments|comment/i)[0].trim();
          }
        }
      }

      return {
        message: postMessage,
        author: authorName
      };
    },
    // URL transformer function - extracts src from iframe and removes query params FOR API CALL ONLY
    (url: string) => {
      let extractedUrl = url;
      
      // Check if input contains iframe tag
      if (url.includes('<iframe') && url.includes('src=')) {
        // Extract src attribute value
        const srcMatch = url.match(/src=["']([^"']+)["']/);
        if (srcMatch && srcMatch[1]) {
          extractedUrl = srcMatch[1];
        }
      }
      
      // Remove query parameters (everything after ?)
      if (extractedUrl.includes('?')) {
        extractedUrl = extractedUrl.split('?')[0];
      }
      
      return extractedUrl;
    }
  );

  return (
    <>
      {loading && <p style={{ color: 'var(--theme-text-500)' }}>Loading data from {platform}...</p>}
      {errorMessage && <p style={{ color: 'var(--theme-error-500)', marginBottom: '15px' }}>Error: {errorMessage}</p>}
      {success && <p style={{ marginTop: '15px', color: 'var(--theme-success-500)' }}>✓ {platform} post data successfully fetched and fields updated</p>}
    </>
  );
};

export const MastodonOEmbed: React.FC = () => {
  const { loading, errorMessage, success, platform } = useSocialOEmbed(
    'Mastodon',
    'MastodonURL',
    {
      author: 'MastodonAuthor',
      embed: 'MastodonEmbed'
    },
    (url) => url.includes('.social/') || url.includes('mastodon.'),
    (data) => {
      let authorName = data.author || '';
      if (!authorName && data.title) {
        const matches = data.title.match(/^([^(]+)/);
        if (matches?.[1]) authorName = matches[1].trim();
      }

      // Extract the embed code from html field
      let embedCode = '';
      if (data.html) {
        embedCode = data.html;
      }

      return {
        author: authorName,
        embed: embedCode
      };
    }
  );

  return (
    <>
      {loading && <p style={{ color: 'var(--theme-text-500)' }}>Loading data from {platform}...</p>}
      {errorMessage && <p style={{ color: 'var(--theme-error-500)', marginBottom: '15px' }}>Error: {errorMessage}</p>}
      {success && <p style={{ marginTop: '15px', color: 'var(--theme-success-500)' }}>✓ {platform} post data successfully fetched and fields updated</p>}
    </>
  );
};

export const ThreadsOEmbed: React.FC = () => {
  const { value: url, setValue: setUrl } = useField<string>({ path: 'ThreadsURL' });

  // Clean the URL when it changes
  useEffect(() => {
    if (url && url.includes('?')) {
      const cleanUrl = url.split('?')[0];
      if (cleanUrl !== url) {
        setUrl(cleanUrl);
      }
    }
  }, [url, setUrl]);

  const { loading, errorMessage, success, platform } = useSocialOEmbed(
    'Threads',
    'ThreadsURL',
    {
      user: 'ThreadsUser',
      author: 'ThreadsAuthor',
      message: 'ThreadsMessage'
    },
    (url) => url.includes('threads.net') || url.includes('threads.com'),
    (data) => {
      let username = '';
      if (data.url) {
        const usernameMatch = data.url.match(/@([A-Za-z0-9._]+)/);
        if (usernameMatch?.[1]) username = usernameMatch[1];
      }

      let authorName = '';
      if (data.title) {
        const authorMatch = data.title.match(/(.*?)\s+\(@[^)]+\)\s+on\s+Threads/);
        if (authorMatch?.[1]) authorName = authorMatch[1].trim();
      }

      return {
        user: username,
        author: authorName,
        message: data.description || ''
      };
    }
  );

  return (
    <>
      {loading && <p style={{ color: 'var(--theme-text-500)' }}>Loading data from {platform}...</p>}
      {errorMessage && <p style={{ color: 'var(--theme-error-500)', marginBottom: '15px' }}>Error: {errorMessage}</p>}
      {success && <p style={{ marginTop: '15px', color: 'var(--theme-success-500)' }}>✓ {platform} post data successfully fetched and fields updated</p>}
    </>
  );
};

export const TikTokOEmbed: React.FC = () => {
  const { value: url, setValue: setUrl } = useField<string>({ path: 'TiktokURL' });

  // Clean the URL when it changes
  useEffect(() => {
    if (url && url.includes('?')) {
      const cleanUrl = url.split('?')[0];
      if (cleanUrl !== url) {
        setUrl(cleanUrl);
      }
    }
  }, [url, setUrl]);

  const { loading, errorMessage, success, platform } = useSocialOEmbed(
    'TikTok',
    'TiktokURL',
    {
      user: 'TiktokUser',
      message: 'TiktokMessage',
      embed: 'TiktokEmbed'
    },
    (url) => url.includes('tiktok.com'),
    (data) => {
      // TikTok data is nested under meta
      const meta = data.meta || data;
      
      let username = '';
      if (meta.author_url) {
        const usernameMatch = meta.author_url.match(/@([A-Za-z0-9._]+)/);
        if (usernameMatch?.[1]) username = usernameMatch[1];
      }

      // Extract blockquote from html (stop at </blockquote>)
      let embedCode = '';
      if (data.html) {
        const blockquoteEnd = data.html.indexOf('</blockquote>');
        if (blockquoteEnd !== -1) {
          embedCode = data.html.substring(0, blockquoteEnd + 13); // +13 to include </blockquote>
        }
      }

      return {
        user: username,
        message: meta.title || '',
        embed: embedCode
      };
    }
  );

  return (
    <>
      {loading && <p style={{ color: 'var(--theme-text-500)' }}>Loading data from {platform}...</p>}
      {errorMessage && <p style={{ color: 'var(--theme-error-500)', marginBottom: '15px' }}>Error: {errorMessage}</p>}
      {success && <p style={{ marginTop: '15px', color: 'var(--theme-success-500)' }}>✓ {platform} post data successfully fetched and fields updated</p>}
    </>
  );
};

export const TwitterOEmbed: React.FC = () => {
  const { loading, errorMessage, success, platform } = useSocialOEmbed(
    'Twitter',
    'TwitterURL',
    {
      user: 'TwitterUser',
      author: 'TwitterAuthor',
      message: 'TwitterMessage',
      pubDate: 'TwitterPubDate'
    },
    (url) => url.includes('twitter.com') || url.includes('x.com'),
    (data) => {
      let username = '';
      const usernameMatch = data.description.match(/@([A-Za-z0-9_]+)/);
      if (usernameMatch?.[1]) username = usernameMatch[1];

      let pubDate = '';
      const dateMatch = data.description.match(/([A-Za-z]+ \d+, \d{4})/);
      if (dateMatch?.[1]) pubDate = dateMatch[1];

      let tweetMessage = '';
      if (data.description.includes('—')) {
        tweetMessage = data.description.split('—')[0].trim();
      } else {
        tweetMessage = data.description.replace(/@.+$/, '').trim();
      }

      return {
        user: username,
        author: data.author || '',
        message: tweetMessage,
        pubDate
      };
    },
    // URL transformer function
    (url: string) => {
      let cleanedUrl = url;
      
      // Replace x.com with twitter.com
      if (cleanedUrl.includes('x.com')) {
        cleanedUrl = cleanedUrl.replace(/x\.com/g, 'twitter.com');
      }
      
      // Remove everything after ? (including the ?)
      if (cleanedUrl.includes('?')) {
        cleanedUrl = cleanedUrl.split('?')[0];
      }
      
      return cleanedUrl;
    }
  );

  return (
    <>
      {loading && <p style={{ color: 'var(--theme-text-500)' }}>Loading data from {platform}...</p>}
      {errorMessage && <p style={{ color: 'var(--theme-error-500)', marginBottom: '15px' }}>Error: {errorMessage}</p>}
      {success && <p style={{ marginTop: '15px', color: 'var(--theme-success-500)' }}>✓ {platform} post data successfully fetched and fields updated</p>}
    </>
  );
};

export const ResetSocialBlock: React.FC = () => {
  const buttonRef = React.useRef<HTMLDivElement>(null);
  
  const socialNetworkField = useField({ path: 'social-network' });
  const blueskyFields = {
    url: useField({ path: 'BlueskyURL' }),
    user: useField({ path: 'BlueskyUser' }),
    author: useField({ path: 'BlueskyAuthor' }),
    message: useField({ path: 'BlueskyMessage' }),
    pubDate: useField({ path: 'BlueskyPubDate' }),
    blockquote: useField({ path: 'BlueskyBlockquote' })
  };
  const facebookFields = {
    url: useField({ path: 'FacebookURL' }),
    user: useField({ path: 'FacebookUser' }),
    message: useField({ path: 'FacebookMessage' })
  };
  const instagramFields = {
    url: useField({ path: 'InstagramURL' }),
    author: useField({ path: 'InstagramAuthor' }),
    message: useField({ path: 'InstagramMessage' }),
    pubDate: useField({ path: 'InstagramPubDate' })
  };
  const linkedinFields = {
    url: useField({ path: 'LinkedinURL' }),
    author: useField({ path: 'LinkedinAuthor' }),
    message: useField({ path: 'LinkedinMessage' })
  };
  const mastodonFields = {
    url: useField({ path: 'MastodonURL' }),
    author: useField({ path: 'MastodonAuthor' }),
    embed: useField({ path: 'MastodonEmbed' })
  };
  const threadsFields = {
    url: useField({ path: 'ThreadsURL' }),
    user: useField({ path: 'ThreadsUser' }),
    author: useField({ path: 'ThreadsAuthor' }),
    message: useField({ path: 'ThreadsMessage' })
  };
  const tiktokFields = {
    url: useField({ path: 'TiktokURL' }),
    user: useField({ path: 'TiktokUser' }),
    message: useField({ path: 'TiktokMessage' })
  };
  const twitterFields = {
    url: useField({ path: 'TwitterURL' }),
    user: useField({ path: 'TwitterUser' }),
    author: useField({ path: 'TwitterAuthor' }),
    message: useField({ path: 'TwitterMessage' }),
    pubDate: useField({ path: 'TwitterPubDate' })
  };

  const clearSocialFields = () => {
    // Clear social network selector
    socialNetworkField.setValue(null);
    
    // Clear all platform fields
    Object.values(blueskyFields).forEach(field => field.setValue(''));
    Object.values(facebookFields).forEach(field => field.setValue(''));
    Object.values(instagramFields).forEach(field => field.setValue(''));
    Object.values(linkedinFields).forEach(field => field.setValue(''));
    Object.values(mastodonFields).forEach(field => field.setValue(''));
    Object.values(threadsFields).forEach(field => field.setValue(''));
    Object.values(tiktokFields).forEach(field => field.setValue(''));
    Object.values(twitterFields).forEach(field => field.setValue(''));
  };

  const deleteSocialBlock = async () => {
    try {
      // First clear all fields
      clearSocialFields();
      
      const findRemoveButton = (): HTMLButtonElement | null => {
        // Start from the current component's position in the DOM
        if (!buttonRef.current) return null;
        
        // Traverse up to find the block container
        let blockContainer = buttonRef.current.closest('[data-block-name="social"]');
        
        // If no data-block-name, try other common block wrapper selectors
        if (!blockContainer) {
          blockContainer = buttonRef.current.closest('.lexical-block') 
            || buttonRef.current.closest('[class*="block"]')
            || buttonRef.current.closest('[class*="Block"]');
        }
        
        if (!blockContainer) {
          console.log('Could not find block container');
          return null;
        }
        
        // Find the remove button within THIS block only
        const removeButton = blockContainer.querySelector('button.LexicalEditorTheme__block__removeButton') as HTMLButtonElement;
        
        if (removeButton) {
          return removeButton;
        }
        
        // Fallback: look for X icon within this block
        const xIcon = blockContainer.querySelector('svg.icon--x');
        if (xIcon) {
          const button = xIcon.closest('button') as HTMLButtonElement;
          if (button) return button;
        }
        
        return null;
      };
      
      const removeButton = findRemoveButton();
      
      if (removeButton) {
        removeButton.click();
      } else {
        alert('Could not find the remove button. Please use the standard remove button at the top of the block (with X icon).');
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('An error occurred while trying to delete the block. Please use the standard remove button.');
    }
  };

  return (
    <div className='field-type btn-contain' ref={buttonRef}>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={clearSocialFields}
        className="btn-first"
      >
        Reset
      </Button>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={deleteSocialBlock}
      >
        Delete
      </Button>
    </div>
  );
};

// Default export for backwards compatibility
const SocialOEmbed = {
  BlueskyOEmbed,
  FacebookOEmbed, 
  InstagramOEmbed,
  LinkedinOEmbed,
  MastodonOEmbed,
  ThreadsOEmbed,
  TikTokOEmbed,
  TwitterOEmbed,
  ResetSocialBlock
};

export default SocialOEmbed;