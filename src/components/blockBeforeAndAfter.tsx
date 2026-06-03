'use client'

import React, { useRef } from 'react';
import { useField } from '@payloadcms/ui';
import { Button } from '@payloadcms/ui';

const BeforeAfterClearer = () => {
  // Get the image fields
  const imageBeforeField = useField({ path: 'ImageBefore' });
  const imageAfterField = useField({ path: 'ImageAfter' });
  
  // Ref to track our component's DOM element
  const componentRef = useRef<HTMLDivElement>(null);
  
  // We'll use the window.location to determine the base URL
  const baseURL = window.location.origin;
  
  // Function to clear all image fields
  const clearBeforeAfterImages = async () => {
    // Store the image IDs for deletion
    const imageIds = [
      imageBeforeField?.value,
      imageAfterField?.value
    ].filter(Boolean);
    
    // Clear the image fields
    if (imageBeforeField?.setValue) {
      imageBeforeField.setValue(null);
    }
    
    if (imageAfterField?.setValue) {
      imageAfterField.setValue(null);
    }
    
    // Delete all images from the media collection
    for (const imageId of imageIds) {
      try {
        const response = await fetch(`${baseURL}/api/media/${imageId}`, {
          method: 'DELETE',
          credentials: 'include', // Important for authentication
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        if (!response.ok) {
          // Silently handle deletion errors
        }
      } catch (error) {
        // Silently handle deletion errors
      }
    }
  };

  // Function to clear images and delete the block
  const deleteBeforeAfterBlock = async () => {
    try {
      // First clear all images
      await clearBeforeAfterImages();
      
      // Enhanced function to find the remove button
      const findRemoveButton = (): HTMLButtonElement | null => {
        console.log('=== Starting remove button search ===');
        
        // SIMPLEST APPROACH: Just find the LexicalEditorTheme__block__removeButton
        // This is clearly the button we want based on the debug output
        const lexicalRemoveButton = document.querySelector('button.LexicalEditorTheme__block__removeButton') as HTMLButtonElement;
        
        if (lexicalRemoveButton) {
          console.log('Found Lexical remove button directly:', lexicalRemoveButton);
          return lexicalRemoveButton;
        }
        
        // Fallback: Find all X icons and look for the one with LexicalEditorTheme in class
        const allXIcons = document.querySelectorAll('svg.icon--x');
        console.log('Found X icons:', allXIcons.length);
        
        for (let i = 0; i < allXIcons.length; i++) {
          const icon = allXIcons[i];
          const button = icon.closest('button') as HTMLButtonElement;
          
          if (button) {
            console.log(`Icon ${i} button classes:`, button.className);
            
            // Check if this button has the Lexical theme class
            if (button.className.includes('LexicalEditorTheme__block__removeButton')) {
              console.log('Found the Lexical block remove button!');
              return button;
            }
          }
        }
        
        console.log('No remove button found');
        return null;
      };
      
      const removeButton = findRemoveButton();
      
      if (removeButton) {
        console.log('Attempting to click remove button:', removeButton);
        
        // Use try/catch to handle potential click issues
        try {
          removeButton.click();
          console.log('Click successful');
        } catch (clickError) {
          console.log('Direct click failed, trying event dispatch:', clickError);
          // Try dispatching a click event as a fallback
          const clickEvent = new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            view: window
          });
          removeButton.dispatchEvent(clickEvent);
        }
      } else {
        console.log('=== Debug info ===');
        
        const allXIcons = document.querySelectorAll('svg.icon--x');
        console.log('All X icons on page:', allXIcons);
        allXIcons.forEach((icon, i) => {
          console.log(`Icon ${i}:`, icon);
          console.log(`Icon ${i} button:`, icon.closest('button'));
          console.log(`Icon ${i} button classes:`, icon.closest('button')?.className);
        });
        
        // If we can't find the button, show alert
        alert('Could not find the remove button. Please check the browser console for debug information, then use the standard remove button at the top of the block (with X icon).');
      }
    } catch (error) {
      console.error('Error in deleteBeforeAfterBlock:', error);
      alert('An error occurred while trying to delete the block. Please use the standard remove button.');
    }
  };

  // Render the reset button
  return (
    <div ref={componentRef} className='field-type btn-contain'>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={clearBeforeAfterImages}
        className="btn-first"
      >
        Reset
      </Button>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={deleteBeforeAfterBlock}
      >
        Delete
      </Button>
    </div>
  );
};

export default BeforeAfterClearer;