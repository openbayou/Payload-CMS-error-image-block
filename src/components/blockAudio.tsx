'use client'

import React from 'react';
import { useField } from '@payloadcms/ui';
import { Button } from '@payloadcms/ui';

const ResetAudio = () => {
    // Get references to all the fields we need to work with
    const AudioSelectField = useField({ path: 'audio_select' });
    const AudioURLField = useField({ path: 'audio_url' });
    const AudioField = useField({ path: 'audio' });

    const baseURL = window.location.origin;

    const clearAudioFields = async () => {
        const Audio = AudioField?.value;
        // Clear all field values
        if (AudioSelectField?.setValue) AudioSelectField.setValue(null);
        if (AudioURLField?.setValue) AudioURLField.setValue('');
        if (AudioField?.setValue) AudioField.setValue(null);

        if (Audio) {
            try {
                // Delete the image from the media collection
                const response = await fetch(`${baseURL}/api/media/${Audio}`, {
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
        };
    };

    // Function to clear images and delete the block
    const deleteAudioFields = async () => {
    try {
      // First clear all images
      await clearAudioFields();
      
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
        onClick={clearAudioFields}
        className="btn-first"
        >
        Reset
        </Button>
        <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={deleteAudioFields}
        >
        Delete
        </Button>
    </div>
    );
};

export default ResetAudio;