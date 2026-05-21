"""
Entity and relation extraction from text using LLM
"""

from typing import List, Dict, Optional, Tuple
import json
import re
from ..llm.client import LLMClient, MockLLMClient
from ..core.config import settings


class EntityExtractor:
    """Extract entities and relations from text using LLM"""
    
    def __init__(self, llm_client: Optional[LLMClient] = None):
        """
        Initialize entity extractor
        
        Args:
            llm_client: LLM client for extraction (optional, creates one if not provided)
        """
        if llm_client:
            self.llm_client = llm_client
        else:
            try:
                self.llm_client = LLMClient(
                    provider=settings.DEFAULT_LLM_PROVIDER,
                    model=settings.DEFAULT_LLM_MODEL
                )
                if not self.llm_client.is_configured():
                    print("Warning: LLM API key not configured, using mock client for entity extraction")
                    self.llm_client = MockLLMClient()
            except Exception as e:
                print(f"Error initializing LLM client for entity extraction: {e}")
                self.llm_client = MockLLMClient()
    
    def extract_entities(self, text: str, max_entities: int = 20) -> List[Dict]:
        """
        Extract entities from text
        
        Args:
            text: Text to extract entities from
            max_entities: Maximum number of entities to extract
            
        Returns:
            List of entity dicts with 'name' and 'type' keys
        """
        if not text or len(text.strip()) < 10:
            return []
        
        # Truncate text if too long
        if len(text) > 8000:
            text = text[:8000]
        
        prompt = f"""Extract key entities from the following text. Focus on:
- PERSON: People's names
- CONCEPT: Important ideas, theories, methods
- TOOL: Software, libraries, frameworks
- ORGANIZATION: Companies, institutions
- TECHNOLOGY: Technologies, programming languages

Return a JSON array of entities with 'name' and 'type' keys.
Example: [{{"name": "Python", "type": "TOOL"}}, {{"name": "Machine Learning", "type": "CONCEPT"}}]

Text:
{text}

Entities (JSON array):"""
        
        try:
            messages = [{"role": "user", "content": prompt}]
            response = self.llm_client.chat(messages, temperature=0.3, max_tokens=1000)
            
            # Parse JSON response
            entities = self._parse_json_response(response)
            
            # Validate and clean entities
            cleaned_entities = []
            for entity in entities[:max_entities]:
                if isinstance(entity, dict) and 'name' in entity and 'type' in entity:
                    # Clean name
                    name = entity['name'].strip()
                    if len(name) > 1 and len(name) < 100:
                        # Normalize type
                        entity_type = entity['type'].upper()
                        if entity_type in ['PERSON', 'CONCEPT', 'TOOL', 'ORGANIZATION', 'TECHNOLOGY']:
                            cleaned_entities.append({
                                'name': name,
                                'type': entity_type
                            })
            
            return cleaned_entities
            
        except Exception as e:
            print(f"Error extracting entities: {e}")
            return []
    
    def extract_relations(self, text: str, entities: List[Dict], max_relations: int = 30) -> List[Dict]:
        """
        Extract relations between entities from text
        
        Args:
            text: Text to extract relations from
            entities: List of entities (from extract_entities)
            max_relations: Maximum number of relations to extract
            
        Returns:
            List of relation dicts with 'source', 'target', and 'relation_type' keys
        """
        if not text or len(text.strip()) < 10 or not entities:
            return []
        
        # Truncate text if too long
        if len(text) > 8000:
            text = text[:8000]
        
        # Create entity list for prompt
        entity_list = "\n".join([f"- {e['name']} ({e['type']})" for e in entities[:20]])
        
        prompt = f"""Given the following text and entities, identify relationships between entities.

Entities:
{entity_list}

Text:
{text}

Return a JSON array of relationships with 'source', 'target', and 'relation_type' keys.
Example: [{{"source": "Python", "target": "Machine Learning", "relation_type": "used_for"}}]

Relationships (JSON array):"""
        
        try:
            messages = [{"role": "user", "content": prompt}]
            response = self.llm_client.chat(messages, temperature=0.3, max_tokens=1500)
            
            # Parse JSON response
            relations = self._parse_json_response(response)
            
            # Validate and clean relations
            entity_names = {e['name'] for e in entities}
            cleaned_relations = []
            
            for relation in relations[:max_relations]:
                if isinstance(relation, dict):
                    source = relation.get('source', '').strip()
                    target = relation.get('target', '').strip()
                    relation_type = relation.get('relation_type', '').strip()
                    
                    # Validate that source and target are in entity list
                    if source in entity_names and target in entity_names and relation_type:
                        cleaned_relations.append({
                            'source': source,
                            'target': target,
                            'relation_type': relation_type,
                            'weight': 1.0
                        })
            
            return cleaned_relations
            
        except Exception as e:
            print(f"Error extracting relations: {e}")
            return []
    
    def extract_from_document(self, text: str, document_id: str) -> Tuple[List[Dict], List[Dict]]:
        """
        Extract entities and relations from a document
        
        Args:
            text: Document text
            document_id: Document ID for reference
            
        Returns:
            Tuple of (entities, relations)
        """
        # Extract entities
        entities = self.extract_entities(text)
        
        # Extract relations
        relations = self.extract_relations(text, entities)
        
        # Add document reference to entities
        for entity in entities:
            entity['document_id'] = document_id
        
        return entities, relations
    
    def _parse_json_response(self, response: str) -> List[Dict]:
        """Parse JSON response from LLM"""
        try:
            # Try to find JSON array in response
            json_match = re.search(r'\[.*\]', response, re.DOTALL)
            if json_match:
                json_str = json_match.group()
                return json.loads(json_str)
            
            # Try to parse entire response as JSON
            return json.loads(response)
            
        except json.JSONDecodeError:
            # Try to fix common JSON issues
            try:
                # Remove markdown code blocks
                response = re.sub(r'```json\s*', '', response)
                response = re.sub(r'```\s*', '', response)
                
                # Try again
                json_match = re.search(r'\[.*\]', response, re.DOTALL)
                if json_match:
                    json_str = json_match.group()
                    return json.loads(json_str)
            except:
                pass
            
            print(f"Failed to parse JSON response: {response[:200]}...")
            return []


class MockEntityExtractor(EntityExtractor):
    """Mock entity extractor for testing"""
    
    def __init__(self):
        self.llm_client = MockLLMClient()
    
    def extract_entities(self, text: str, max_entities: int = 20) -> List[Dict]:
        """Return mock entities"""
        return [
            {"name": "Machine Learning", "type": "CONCEPT"},
            {"name": "Python", "type": "TOOL"},
            {"name": "Neural Networks", "type": "CONCEPT"},
            {"name": "Deep Learning", "type": "CONCEPT"},
            {"name": "TensorFlow", "type": "TOOL"},
        ][:max_entities]
    
    def extract_relations(self, text: str, entities: List[Dict], max_relations: int = 30) -> List[Dict]:
        """Return mock relations"""
        return [
            {"source": "Python", "target": "Machine Learning", "relation_type": "used_for", "weight": 1.0},
            {"source": "Neural Networks", "target": "Deep Learning", "relation_type": "part_of", "weight": 1.0},
            {"source": "TensorFlow", "target": "Deep Learning", "relation_type": "implements", "weight": 1.0},
        ][:max_relations]
