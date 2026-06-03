'use client'

import React from 'react';
import { useField } from '@payloadcms/ui';
import { Button } from '@payloadcms/ui';

const sideIMGClearer = () => {
  // Get the image fields
  const imageSideField = useField({ path: 'ImageSide' });
  
  // We'll use the window.location to determine the base URL
  const baseURL = window.location.origin;
  
  // Function to clear only the ImageBefore field
  const clearSideImage = async () => {
    // Only store the ImageBefore ID for deletion if it exists
    const imageId = imageSideField?.value;
    
    if (!imageId) {
      return;
    }
    
    // Clear only the ImageBefore field
    if (imageSideField?.setValue) {
      imageSideField.setValue(null);
    }
    
    // Delete only the ImageBefore from the media collection
    try {
      const response = await fetch(`${baseURL}/api/media/${imageId}`, {
        method: 'DELETE',
        credentials: 'include', // Important for authentication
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
  };

  // Function to clear images and delete the block
  const deleteSideBlock = async () => {
    try {
      // First clear all images
      await clearSideImage();
      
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
            console.log(`Icon ${i} button classes:`, button.className);
            
            // Check if this button has the Lexical theme class
            if (button.className.includes('LexicalEditorTheme__block__removeButton')) {
              return button;
            }
          }
        }
        
        console.log('No remove button found');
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
  };

  // Render the reset button
  return (
    <div className='field-type btn-contain'>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={clearSideImage}
        className="btn-first"
      >
        Reset
      </Button>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={deleteSideBlock}
      >
        Delete
      </Button>
    </div>
  );
};

export default sideIMGClearer;