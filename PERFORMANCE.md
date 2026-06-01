# Performance Optimization Guide

## Overview

This document describes the performance optimizations implemented in Cogni and provides guidance for further optimization.

## Frontend Optimizations

### 1. Virtual Scrolling

Cogni uses virtual scrolling for large lists to minimize DOM nodes:

```typescript
// VirtualList component for lists
<VirtualList
  items={items}
  itemHeight={60}
  containerHeight={400}
  renderItem={(item) => <ItemComponent item={item} />}
/>

// VirtualGrid component for grids
<VirtualGrid
  items={items}
  columns={3}
  itemHeight={120}
  containerHeight={600}
  renderItem={(item) => <CardComponent item={item} />}
/>
```

### 2. Caching

LRU (Least Recently Used) cache is implemented for frequently accessed data:

- **Search Cache**: 50 items, 2-minute TTL
- **Item Cache**: 200 items, 10-minute TTL
- **Graph Cache**: 10 items, 5-minute TTL

```typescript
import { searchCache, itemCache } from '@/utils/cache';

// Use cache for API responses
const cachedResults = searchCache.get(query);
if (cachedResults) {
  return cachedResults;
}

const results = await api.search(query);
searchCache.set(query, results);
```

### 3. Code Splitting

Vite automatically splits code into chunks. Use dynamic imports for large components:

```typescript
const GraphView = React.lazy(() => import('./components/graph/GraphView'));
const TimelineView = React.lazy(() => import('./components/timeline/TimelineView'));
```

### 4. Memoization

Use React.memo and useMemo for expensive computations:

```typescript
const MemoizedComponent = React.memo(Component);

const expensiveResult = useMemo(() => {
  return computeExpensiveValue(data);
}, [data]);
```

## Backend Optimizations

### 1. Database Indexing

Key indexes are created for frequently queried columns:

```python
# In models.py
class KnowledgeItem(Base):
    __tablename__ = "knowledge_items"
    
    id = Column(String, primary_key=True)
    title = Column(String, index=True)  # Indexed for search
    created_at = Column(DateTime, index=True)  # Indexed for sorting
    content_type = Column(Enum(ContentType), index=True)  # Indexed for filtering
```

### 2. Connection Pooling

SQLAlchemy uses connection pooling by default:

```python
engine = create_engine(
    DATABASE_URL,
    pool_size=5,  # Number of connections to keep in pool
    max_overflow=10,  # Additional connections beyond pool_size
    pool_timeout=30,  # Seconds to wait for a connection
    pool_recycle=1800,  # Recycle connections after 30 minutes
)
```

### 3. Batch Operations

Batch database operations when possible:

```python
# Bad: Multiple individual inserts
for item in items:
    db.add(item)
    db.commit()

# Good: Batch insert
db.add_all(items)
db.commit()
```

### 4. Async Operations

Use async for I/O-bound operations:

```python
@router.post("/ingest/file")
async def ingest_file(
    file: UploadFile = File(...),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: Session = Depends(get_db)
):
    # Process file
    content = await file.read()
    
    # Extract entities in background
    background_tasks.add_task(extract_entities_background, item.id, content, db)
    
    return response
```

### 5. Caching

Implement caching for expensive operations:

```python
from functools import lru_cache

@lru_cache(maxsize=100)
def get_embedding(text: str) -> List[float]:
    """Cache embeddings for repeated texts"""
    return embedder.embed(text)
```

## Monitoring

### Performance Metrics

Track key metrics:

```python
import time

start_time = time.time()
result = perform_operation()
duration = time.time() - start_time

logger.info(f"Operation completed in {duration:.3f}s")
```

### Memory Usage

Monitor memory usage:

```python
import psutil

process = psutil.Process()
memory_mb = process.memory_info().rss / 1024 / 1024
logger.info(f"Memory usage: {memory_mb:.1f} MB")
```

## Best Practices

1. **Minimize API Calls**: Use caching and batch operations
2. **Lazy Loading**: Load data only when needed
3. **Debounce Input**: Debounce search and filter inputs
4. **Optimize Images**: Compress images before upload
5. **Use CDN**: Serve static assets from CDN
6. **Monitor Performance**: Track and log performance metrics

## Further Optimization

### Potential Improvements

1. **WebSocket**: Use WebSocket for real-time updates
2. **Service Worker**: Cache assets for offline support
3. **Web Workers**: Offload heavy computation to workers
4. **IndexedDB**: Client-side storage for offline data
5. **Compression**: Enable gzip/brotli compression

### Profiling

Use browser DevTools for profiling:

1. **Performance Tab**: Record and analyze runtime performance
2. **Memory Tab**: Identify memory leaks
3. **Network Tab**: Optimize network requests
4. **Lighthouse**: Run performance audits

## References

- [React Performance Optimization](https://react.dev/reference/react/memo)
- [Vite Performance](https://vitejs.dev/guide/performance)
- [FastAPI Performance](https://fastapi.tiangolo.com/tutorial/async/)
- [SQLAlchemy Performance](https://docs.sqlalchemy.org/en/20/faq/performance.html)
