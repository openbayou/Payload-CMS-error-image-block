'use client'

import React from 'react';
import { useField } from '@payloadcms/ui';
import { Button } from '@payloadcms/ui';

const ImageClearer = () => {
  // Get the number of images field
  const numberImagesField = useField({ path: 'numberImages' });
  
  // Create an array of 25 possible image fields
  const imageFields = Array.from({ length: 25 }, (_, i) => {
    const fieldName = `Image${(i + 1).toString().padStart(2, '0')}`;
    return useField({ path: fieldName });
  });
  
  // Also get the width settings fields
  const imgFullField = useField({ path: 'img_full' });
  const imgSetWidthField = useField({ path: 'img_set_width' });
  const imgWidthField = useField({ path: 'img_width' });
  
  // We'll use the window.location to determine the base URL
  const baseURL = window.location.origin;
  
  // Function to clear all image fields
  const imgclearAllImages = async () => {
    // Store all current image IDs for deletion
    const imageIds = imageFields
      .map(field => field?.value)
      .filter(Boolean);
    
    // Reset the number of images
    if (numberImagesField?.setValue) {
      numberImagesField.setValue(null);
    }
    
    // Clear all image fields
    imageFields.forEach(field => {
      if (field?.setValue) {
        field.setValue(null);
      }
    });
    
    // Reset width settings
    if (imgFullField?.setValue) imgFullField.setValue(false);
    if (imgSetWidthField?.setValue) imgSetWidthField.setValue(false);
    if (imgWidthField?.setValue) imgWidthField.setValue('');
    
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
          // Silently handle the error - could add error handling here if needed
        }
      } catch (error) {
        // Silently handle the error - could add error handling here if needed
      }
    }
  };

  // Function to clear images and delete the block
  const imgclearAndDeleteBlock = async () => {
    try {
      // First clear all images
      await imgclearAllImages();
      
      // Then find and click the remove button
      const findRemoveButton = () => {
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
        // Click the remove button - cast to HTMLElement to access click()
        (removeButton as HTMLElement).click();
      } else {
        // If we can't find the button, show a message
        alert('Could not find the remove button. Please use the standard remove button at the top of the block (with X icon).');
      }
    } catch (error) {
      alert('An error occurred while trying to delete the block. Please use the standard remove button.');
    }
  };

  // Render both buttons
  return (
    <div className='field-type btn-contain'>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={imgclearAllImages}
        className="btn-first"
      >
        Reset
      </Button>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={imgclearAndDeleteBlock}
      >
        Delete Block
      </Button>
    </div>
  );
};

export default ImageClearer;