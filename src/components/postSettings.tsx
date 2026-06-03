'use client'

import React, { useEffect, useCallback } from 'react';
import { useField, useForm, useFormFields } from '@payloadcms/ui';
import { Button } from '@payloadcms/ui';

// Reset Post Settings Component
export const ResetPostSettings = () => {
  // Based on the DOM structure, access fields with the array index
  // Format: postSettings.0.field_name
  const coverImageField = useField({ path: 'postSettings.0.cover_image' });
  const postTypeField = useField({ path: 'postSettings.0.post_type' });
  const oldFormatField = useField({ path: 'postSettings.0.old_format' });
  const oldFormat575Field = useField({ path: 'postSettings.0.old_format-575' });
  const removeSocialField = useField({ path: 'postSettings.0.remove-social' });
  const verticalThumbnailField = useField({ path: 'postSettings.0.vertical-thumbnail' });
  const reveille = useField({ path: 'postSettings.0.post_reveille' });
  const postLocation = useField({ path: 'postSettings.0.post_location' });
  const postLocationDate = useField({ path: 'postSettings.0.post_location_localtime_date' });
  const postLocationSetDate = useField({ path: 'postSettings.0.post_location_set_time' });
  
  // Add the text fields that need to be cleared
  const postLocationTextField = useField({ path: 'postSettings.0.post_location_text' });
  const postDescriptionField = useField({ path: 'postSettings.0.post_description' });
  
  // Add the array field for post_summary
  const postSummaryField = useField({ path: 'postSettings.0.post_summary' });
  
  // We'll use the window.location to determine the base URL
  const baseURL = window.location.origin;
  
  // Function to reset all fields
  const resetpostFields = async () => {
    // Store the current image ID if it exists for later deletion
    const imageId = coverImageField?.value;
    
    // Clear the cover image upload field
    if (coverImageField?.setValue) coverImageField.setValue(null);
    
    // Reset radio button to 'normal'
    if (postTypeField?.setValue) postTypeField.setValue('normal');
    
    // Reset all checkbox values to false
    if (oldFormatField?.setValue) oldFormatField.setValue(false);
    if (oldFormat575Field?.setValue) oldFormat575Field.setValue(false);
    if (removeSocialField?.setValue) removeSocialField.setValue(false);
    if (verticalThumbnailField?.setValue) verticalThumbnailField.setValue(false);
    if (reveille?.setValue) reveille.setValue(false);
    if (postLocation?.setValue) postLocation.setValue(false);
    if (postLocationSetDate?.setValue) postLocationSetDate.setValue(false);
    
    // Clear text fields
    if (postLocationTextField?.setValue) postLocationTextField.setValue('');
    if (postDescriptionField?.setValue) postDescriptionField.setValue('');
    if (postLocationDate?.setValue) postLocationDate.setValue('');
    
    // Clear the post_summary array
    if (postSummaryField?.setValue) postSummaryField.setValue([]);
    
    // If there was an image, try to delete it from the media collection
    if (imageId) {
      try {
        // Delete the image from the media collection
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

  // Render the reset button
  return (
    <div className='field-type btn-contain'>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={resetpostFields}
      >
        Reset
      </Button>
    </div>
  );
};

// Auto Date Time Field Component
export const AutoDateTimeField = () => {
  const { dispatchFields } = useForm();
  const dateField = useFormFields(([fields]) => fields['postSettings.0.post_location_localtime_date']);

  const setCurrentDateTime = useCallback(() => {
    try {
      const now = new Date();
      const currentDateTime = now.toISOString();
      
      dispatchFields({
        type: 'UPDATE',
        path: 'postSettings.0.post_location_localtime_date',
        value: currentDateTime,
      });
      
    } catch (error) {
      // Silently handle the error - could add error handling here if needed
    }
  }, [dispatchFields]);

  // Auto-set current time when component mounts (field becomes visible) and field is empty
  useEffect(() => {
    if (!dateField?.value) {
      setCurrentDateTime();
    }
  }, [dateField?.value, setCurrentDateTime]);

  return null; // This component doesn't render anything visible
};

// Default export (you can choose which one to export as default)
export default ResetPostSettings;