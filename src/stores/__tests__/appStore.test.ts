/**
 * Tests for appStore
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { useAppStore } from '../appStore'

describe('appStore', () => {
  beforeEach(() => {
    // Reset store state
    useAppStore.setState({
      currentView: 'knowledge',
      sidebarCollapsed: false,
      chatVisible: true,
      selectedItemId: null,
      knowledgeItems: [],
    })
  })

  it('should have correct initial state', () => {
    const state = useAppStore.getState()
    expect(state.currentView).toBe('knowledge')
    expect(state.sidebarCollapsed).toBe(false)
    expect(state.chatVisible).toBe(true)
    expect(state.selectedItemId).toBeNull()
    expect(state.knowledgeItems).toEqual([])
  })

  it('should set current view', () => {
    const { setCurrentView } = useAppStore.getState()
    
    setCurrentView('graph')
    expect(useAppStore.getState().currentView).toBe('graph')
    
    setCurrentView('timeline')
    expect(useAppStore.getState().currentView).toBe('timeline')
    
    setCurrentView('insights')
    expect(useAppStore.getState().currentView).toBe('insights')
    
    setCurrentView('settings')
    expect(useAppStore.getState().currentView).toBe('settings')
  })

  it('should toggle sidebar', () => {
    const { toggleSidebar } = useAppStore.getState()
    
    expect(useAppStore.getState().sidebarCollapsed).toBe(false)
    
    toggleSidebar()
    expect(useAppStore.getState().sidebarCollapsed).toBe(true)
    
    toggleSidebar()
    expect(useAppStore.getState().sidebarCollapsed).toBe(false)
  })

  it('should toggle chat', () => {
    const { toggleChat } = useAppStore.getState()
    
    expect(useAppStore.getState().chatVisible).toBe(true)
    
    toggleChat()
    expect(useAppStore.getState().chatVisible).toBe(false)
    
    toggleChat()
    expect(useAppStore.getState().chatVisible).toBe(true)
  })

  it('should set selected item id', () => {
    const { setSelectedItemId } = useAppStore.getState()
    
    setSelectedItemId('item-1')
    expect(useAppStore.getState().selectedItemId).toBe('item-1')
    
    setSelectedItemId(null)
    expect(useAppStore.getState().selectedItemId).toBeNull()
  })

  it('should set knowledge items', () => {
    const { setKnowledgeItems } = useAppStore.getState()
    
    const items = [
      {
        id: '1',
        title: 'Test Item',
        content_type: 'markdown',
        created_at: '2026-05-21T10:00:00Z',
      },
    ]
    
    setKnowledgeItems(items)
    expect(useAppStore.getState().knowledgeItems).toEqual(items)
  })

  it('should add knowledge item', () => {
    const { addKnowledgeItem } = useAppStore.getState()
    
    const item1 = {
      id: '1',
      title: 'Item 1',
      content_type: 'markdown',
      created_at: '2026-05-21T10:00:00Z',
    }
    
    const item2 = {
      id: '2',
      title: 'Item 2',
      content_type: 'pdf',
      created_at: '2026-05-21T11:00:00Z',
    }
    
    addKnowledgeItem(item1)
    expect(useAppStore.getState().knowledgeItems).toEqual([item1])
    
    addKnowledgeItem(item2)
    // New items are prepended
    expect(useAppStore.getState().knowledgeItems).toEqual([item2, item1])
  })
})
