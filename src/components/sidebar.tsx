'use client'
import React, { useEffect, useState } from 'react';

const PayloadWithClosedSidebar = () => {
  const [isDocumentFieldsVisible, setIsDocumentFieldsVisible] = useState(true);

  useEffect(() => {
    const forceSidebarClosed = () => {
      const sidebar = document.querySelector('.nav');
      const templateDiv = document.querySelector('.template-default');
      
      if (sidebar && sidebar.classList.contains('nav--nav-open')) {
        sidebar.classList.remove('nav--nav-open');
      }
      
      if (templateDiv && templateDiv.classList.contains('template-default--nav-open')) {
        templateDiv.classList.remove('template-default--nav-open');
      }
    };
    
    // Close sidebar immediately
    forceSidebarClosed();
    
    // Set up observer to watch for class changes
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
          forceSidebarClosed();
        }
      });
    });
    
    // Observe both elements
    const sidebar = document.querySelector('.nav');
    const templateDiv = document.querySelector('.template-default');
    
    if (sidebar) {
      observer.observe(sidebar, { attributes: true, attributeFilter: ['class'] });
    }
    
    if (templateDiv) {
      observer.observe(templateDiv, { attributes: true, attributeFilter: ['class'] });
    }
    
    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const addToggleButton = () => {
      // Find the save button or form actions container
      const saveButton = document.querySelector('[type="submit"]') || 
                        document.querySelector('.form-submit') ||
                        document.querySelector('.btn--style-primary');
      
      if (!saveButton) return;

      // Check if button already exists
      if (document.querySelector('#document-fields-toggle')) return;

      // Create the toggle button
      const toggleButton = document.createElement('button');
      toggleButton.id = 'document-fields-toggle';
      toggleButton.type = 'button';
      toggleButton.className = 'btn sidebar-btn btn--icon-style-without-border btn--size-medium btn--withoutPopup btn--style-primary btn--withoutPopup';
      toggleButton.innerHTML = `
        <svg fill="none" height="20" viewBox="0 0 24 24" width="20" xmlns="http://www.w3.org/2000/svg" style="color: black;">
          <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
          <path d="M15 3v18" stroke="currentColor" strokeWidth="2"/>
        </svg>
      `;

      // Add click handler
      toggleButton.addEventListener('click', () => {
        setIsDocumentFieldsVisible(prev => !prev);
      });

      // Insert button next to save button
      if (saveButton.parentNode) {
        saveButton.parentNode.insertBefore(toggleButton, saveButton.nextSibling);
      }
    };

    // Add button after a short delay to ensure DOM is ready
    const timer = setTimeout(addToggleButton, 100);
    
    // Also try to add it on DOM changes
    const observer = new MutationObserver(() => {
      addToggleButton();
    });
    
    observer.observe(document.body, { 
      childList: true, 
      subtree: true 
    });

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [isDocumentFieldsVisible]);

  useEffect(() => {
    // Toggle the document fields sidebar visibility
    const toggleDocumentFields = () => {
      const documentFieldsSidebar = document.querySelector('.document-fields__sidebar-wrap') as HTMLElement;
      const templateDefault = document.querySelector('.template-default') as HTMLElement;
      
      if (documentFieldsSidebar) {
        // Add transition for smooth animation
        documentFieldsSidebar.style.transition = 'transform 0.3s ease, opacity 0.3s ease';
        
        if (isDocumentFieldsVisible) {
          documentFieldsSidebar.style.width = '300px';
          documentFieldsSidebar.style.transform = 'translateX(0)';
          documentFieldsSidebar.style.opacity = '1';
        } else {
          documentFieldsSidebar.style.transform = 'translateX(100%)';
          documentFieldsSidebar.style.opacity = '0';
          // Hide after animation completes
          setTimeout(() => {
            if (documentFieldsSidebar.style.opacity === '0') {
              documentFieldsSidebar.style.width = '0px';
            }
          }, 300);
        }
      }

      // Apply width changes to template-default with animation
      if (templateDefault) {
        templateDefault.style.transition = 'width 0.3s ease';
        templateDefault.style.width = isDocumentFieldsVisible ? 'calc(100% - 300px)' : 'calc(100% - 0px)';
      }
    };

    toggleDocumentFields();

    // Update button text
    const toggleButton = document.querySelector('#document-fields-toggle');
    if (toggleButton) {
      // Icon doesn't need text updates, but we could add title attribute for accessibility
      toggleButton.setAttribute('title', isDocumentFieldsVisible ? 'Hide Fields' : 'Show Fields');

      if (isDocumentFieldsVisible) {
        toggleButton.classList.remove('sidebar-hidden');
      } else {
        toggleButton.classList.add('sidebar-hidden');
      }
    }
  }, [isDocumentFieldsVisible]);

  return null;
};

export default PayloadWithClosedSidebar;