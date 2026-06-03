'use client'

import React, { useState } from 'react'
import { useField } from '@payloadcms/ui'
import { Button } from '@payloadcms/ui'

// Shared types
interface FieldProps {
  path: string
  name?: string
  value?: any
  field?: {
    relationTo?: string | string[]
    name?: string
  }
  DefaultField?: React.ComponentType<any>
}

// Gallery management component
export const DeleteGalleryButton: React.FC<FieldProps> = (props) => {
  const { path } = props
  const [isDeleting, setIsDeleting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  
  // Extract paths
  const parentPath = path.includes('.') ? path.substring(0, path.lastIndexOf('.')) : ''
  const galleryPath = parentPath ? `${parentPath}.gallery` : 'gallery'
  
  const { value: galleryValue, setValue: setGalleryValue } = useField<any>({ path: galleryPath })
  
  const galleryDelete = async () => {
    setErrorMessage('')
    
    if (!galleryValue || (Array.isArray(galleryValue) && galleryValue.length === 0)) {
      return
    }
    
    const galleryItems = Array.isArray(galleryValue) ? galleryValue : [galleryValue]
    setIsDeleting(true)
    
    try {
      const imageIds = galleryItems.map((item: any) => {
        if (typeof item === 'object' && item !== null) {
          return item.id || item.value || item._id
        }
        return item
      }).filter(Boolean)
      
      if (imageIds.length === 0) {
        setIsDeleting(false)
        return
      }
      
      const token = localStorage.getItem('payload-token')
      
      const deletePromises = imageIds.map(async (id: string | number) => {
        const response = await fetch(`/api/media/${id}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `JWT ${token}` } : {})
          }
        })
        
        if (!response.ok) {
          const responseText = await response.text()
          let errorMsg = 'Failed to delete image'
          try {
            const errorJson = JSON.parse(responseText)
            errorMsg = errorJson.message || errorMsg
          } catch (e) {
            errorMsg = responseText || errorMsg
          }
          throw new Error(errorMsg)
        }
        
        return id
      })
      
      await Promise.all(deletePromises)
      setGalleryValue([])
      
    } catch (error: any) {
      setErrorMessage(`Error: ${error.message}`)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className='field-type btn-contain'>
      {errorMessage && <div className="error-message">{errorMessage}</div>}
      <Button 
        buttonStyle="secondary"
        size="small" 
        onClick={galleryDelete}
        disabled={isDeleting}
        className="btn-first"
      >
        {isDeleting ? 'Deleting...' : 'Reset'}
      </Button>
    </div>
  )
}

// Default export for backward compatibility
export default DeleteGalleryButton