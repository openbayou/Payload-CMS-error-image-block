// src/app/(openbayou)/files/renderLexical.tsx

import React from 'react';
import type { SerializedEditorState, SerializedLexicalNode } from 'lexical';

const ImageBlock = React.lazy(() => import('../files/renderBlocksComp').then(m => ({ default: m.ImageBlock })));
const AudioBlock = React.lazy(() => import('../files/renderBlocksComp').then(m => ({ default: m.AudioBlock })));
const BeforeAfterBlock = React.lazy(() => import('../files/renderBlocksComp').then(m => ({ default: m.BeforeAfterBlock })));
const VideoBlock = React.lazy(() => import('../files/renderBlocksComp').then(m => ({ default: m.VideoBlock })));

export function renderLexicalContent(content: SerializedEditorState) {
  if (!content?.root?.children) return null;
  
  return (
    <>
      {content.root.children.map((node, index) => renderNode(node, index))}
    </>
  );
}

function renderNode(node: SerializedLexicalNode, key: number): React.ReactNode {
  const nodeType = node.type;
  
  switch (nodeType) {
    case 'paragraph':
      return <p key={key}>{renderChildren((node as any).children)}</p>;
    
    case 'heading':
      return renderHeading(node as any, key);
    
    case 'list':
      const ListTag = (node as any).listType === 'bullet' ? 'ul' : 'ol';
      return <ListTag key={key}>{renderChildren((node as any).children)}</ListTag>;
    
    case 'listitem':
      return <li key={key}>{renderChildren((node as any).children)}</li>;
    
    case 'text':
      return renderTextNode(node as any, key);
    
    case 'link':
      return (
        <a key={key} href={(node as any).url} target="_blank" rel="noopener noreferrer">
          {renderChildren((node as any).children)}
        </a>
      );
    
    case 'block':
      return renderBlock(node as any, key);
    
    case 'linebreak':
      return <br key={key} />;
    
    default:
      return null;
  }
}

function renderHeading(node: any, key: number): React.ReactNode {
  const children = renderChildren(node.children);
  
  switch (node.tag) {
    case 'h1':
      return <h1 key={key}>{children}</h1>;
    case 'h2':
      return <h2 key={key}>{children}</h2>;
    case 'h3':
      return <h3 key={key}>{children}</h3>;
    case 'h4':
      return <h4 key={key}>{children}</h4>;
    case 'h5':
      return <h5 key={key}>{children}</h5>;
    case 'h6':
      return <h6 key={key}>{children}</h6>;
    default:
      return <h2 key={key}>{children}</h2>;
  }
}

function renderTextNode(node: any, key: number): React.ReactNode {
  let text: React.ReactNode = node.text;
  
  if (!node.format) return <span key={key}>{text}</span>;
  
  // Bold (format & 1)
  if (node.format & 1) text = <strong>{text}</strong>;
  
  // Italic (format & 2)
  if (node.format & 2) text = <em>{text}</em>;
  
  // Strikethrough (format & 8)
  if (node.format & 8) text = <s>{text}</s>;
  
  // Underline (format & 16)
  if (node.format & 16) text = <u>{text}</u>;
  
  // Code (format & 32)
  if (node.format & 32) text = <code>{text}</code>;
  
  return <span key={key}>{text}</span>;
}

function renderChildren(children: SerializedLexicalNode[] | undefined) {
  if (!children) return null;
  return children.map((child, index) => renderNode(child, index));
}

function renderBlock(node: any, key: number): React.ReactNode {
  const fields = node.fields;
  
  if (!fields?.blockType) return null;
  
  switch (fields.blockType) {
    case 'block-image':
      return (
        <React.Suspense key={key} fallback={<div>Loading...</div>}>
          <ImageBlock fields={fields} />
        </React.Suspense>
      );
    
    case 'block-video':
     return (
       <React.Suspense key={key} fallback={<div>Loading...</div>}>
         <VideoBlock fields={fields} />
       </React.Suspense>
     );
    
    case 'block-audio':
      return (
        <React.Suspense key={key} fallback={<div>Loading...</div>}>
          <AudioBlock fields={fields} />
        </React.Suspense>
      );
    case 'block-beforeandafter':
      return (
        <React.Suspense key={key} fallback={<div>Loading...</div>}>
          <BeforeAfterBlock fields={fields} />
        </React.Suspense>
      );
    case 'block-link':
      return <LinkBlock key={key} fields={fields} />;
        
    case 'block-beforeandafter':
      return <BeforeAfterBlock key={key} fields={fields} />;
    
    case 'block-sideimage':
      return <SideImageBlock key={key} fields={fields} />;
    
    case 'block-social':
      return <SocialBlock key={key} fields={fields} />;
       
    default:
      return null;
  }
}

// Helper function to get media URL
function getMediaUrl(media: any): string {
  if (typeof media === 'string') {
    return `/api/media/file/${media}`;
  }
  if (media?.url) {
    return media.url;
  }
  if (media?.filename) {
    return `/media/${media.filename}`;
  }
  return '';
}

function LinkBlock({ fields }: { fields: any }) {
  // Get the first-img size filename
  const imageUrl = fields.linkImg?.sizes?.['first-img-media']?.filename || fields.linkImg?.filename || fields.linkImg;

  return (
    <div className="link-block">
      <a href={fields.linkURL} target="_blank" rel="noopener noreferrer">
        {imageUrl && (
          <img src={getMediaUrl(imageUrl)} alt={fields.linkTitle || ''} />
        )}</a>
        <div className="link-contain">
            <a href={fields.linkURL} target="_blank" rel="noopener noreferrer"><div className='link-title'>{fields.linkTitle}</div></a>
            {fields.linkDesc && <div className='link-content'>{fields.linkDesc}</div>}
            {(fields.linkAuthor || fields.linkSite) && (
            <div className='link-site'>
            {fields.linkAuthor && <span>{fields.linkAuthor}</span>}
            {fields.linkAuthor && fields.linkSite && ' / '}
            {fields.linkSite && <span>{fields.linkSite}</span>}
            </div>
            )}
        </div>
    </div>
  );
}

function SideImageBlock({ fields }: { fields: any }) {
  const imageSize = fields.side_img_full ? 'first-img-media' : 'thumbnail';
  const imageUrl = fields.ImageSide?.sizes?.[imageSize]?.url || getMediaUrl(fields.ImageSide);
  
  const position = fields.side_img_full ? '' : (fields.sideimg_position || 'sideimg_pos_left');
  const isLarger = fields.side_img_larger ? 'side-img-larger' : '';
  const isFull = fields.side_img_full ? 'side-img-full' : '';

  const alt = fields.ImageSide?.alt || '';
  const description = fields.ImageSide?.description?.text || fields.ImageSide?.description || '';
  const credit = fields.ImageSide?.credit?.text || fields.ImageSide?.credit || '';

  return (
    <div className={`side-image-block ${position} ${isLarger} ${isFull}`.trim()}>
      <img src={imageUrl} alt={alt} />
      {(description || credit) && (
        <div className='image-caption'>
          {description}
          {credit && <span className="image-credit"> — Image credit: {credit}</span>}
        </div>
      )}
    </div>
  );
}

function SocialBlock({ fields }: { fields: any }) {
  const platform = fields['social-network'];
  
  return (
    <div className={`social-block ${platform || 'no-platform'}`}>
      {platform === 'bluesky' && fields.BlueskyURL && (
        <div dangerouslySetInnerHTML={{ 
          __html: `
            ${fields.BlueskyBlockquote}
              ${fields.BlueskyMessage ? `<p lang="en">${fields.BlueskyMessage}</p>` : ''}
              ${fields.BlueskyAuthor ? `<span>— ${fields.BlueskyAuthor}</span>` : ''}
              ${fields.BlueskyUser ? `<span> (@${fields.BlueskyUser}) </span>` : ''}
              <a href="${fields.BlueskyURL}">${fields.BlueskyPubDate || fields.BlueskyURL}</a>
            </blockquote>
          `
        }} />
      )}
      
      {platform === 'fb' && fields.FacebookURL && (
        <div className={`social-fields facebook ${fields.FacebookPostType ? `fb-${fields.FacebookPostType}` : ''}`}>
          {/* Facebook embed container */}
          <div id="fb-root"></div>
          <div className="fb-post" data-href={fields.FacebookURL}></div>
        </div>
      )}
      
      {platform === 'insta' && fields.InstagramURL && (
        <blockquote 
          className="instagram-media" 
          data-instgrm-captioned 
          data-instgrm-permalink={fields.InstagramURL}
          data-instgrm-version="14" 
          style={{
            background: '#FFF',
            border: 0,
            borderRadius: '3px',
            boxShadow: '0 0 1px 0 rgba(0,0,0,0.5),0 1px 10px 0 rgba(0,0,0,0.15)',
            margin: '1px',
            maxWidth: '540px',
            minWidth: '326px',
            padding: 0,
            width: 'calc(100% - 2px)'
          }}
        >
          <div style={{ 
            padding: '16px',
            minHeight: '200px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center'
          }}>
            <a 
              href={fields.InstagramURL}
              style={{
                background: '#FFFFFF',
                lineHeight: 0,
                padding: 0,
                textAlign: 'center',
                textDecoration: 'none',
                width: '100%'
              }}
              target="_blank"
              rel="noopener noreferrer"
            >
              <div>
                <div style={{
                  color: '#3897f0',
                  fontFamily: 'Arial,sans-serif',
                  fontSize: '14px',
                  fontStyle: 'normal',
                  fontWeight: 550,
                  lineHeight: '18px'
                }}>
                  View this post on Instagram
                </div>
              </div>
            </a>
          </div>
        </blockquote>
      )}
      
      {platform === 'linkedin' && fields.LinkedinURL && (
        <div className="social-fields linkedin-fields">
          <div dangerouslySetInnerHTML={{ __html: fields.LinkedinURL }} />
        </div>
      )}
      
      {platform === 'mastodon' && fields.MastodonURL && (
        <div className="social-fields mastodon-fields">
          <div dangerouslySetInnerHTML={{ __html: fields.MastodonEmbed }} />
        </div>
      )}
      
      {platform === 'threads' && fields.ThreadsURL && (
        <div className="social-fields threads-fields">
          <blockquote 
            className="text-post-media" 
            data-text-post-permalink={fields.ThreadsURL}
            data-text-post-version="0" 
            style={{ 
              margin:0
            }}
          >
            <a 
              href={fields.ThreadsURL}
              style={{ 
                background: '#FFFFFF',
                lineHeight: 0,
                padding: '0 0',
                textAlign: 'center',
                textDecoration: 'none',
                width: '100%',
                fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif'
              }} 
              target="_blank"
              rel="noopener noreferrer"
            >
            </a>
          </blockquote>
        </div>
      )}
      
      {platform === 'tiktok' && fields.TiktokURL && (
        <div className="social-fields tiktok-fields">
          <div dangerouslySetInnerHTML={{ __html: fields.TiktokEmbed }} />
        </div>
      )}
      
      {platform === 'twitter' && fields.TwitterURL && (
        <blockquote className="twitter-tweet">
          {fields.TwitterMessage && <p lang="en" dir="ltr">{fields.TwitterMessage}</p>}
          {fields.TwitterAuthor && <span>— {fields.TwitterAuthor}</span>}
          {fields.TwitterUser && <span> (@{fields.TwitterUser}) </span>}
          <a href={fields.TwitterURL}> on {fields.TwitterPubDate || fields.TwitterURL}</a>
        </blockquote>
      )}
    </div>
  );
}