"""
Test script for Chat API
"""

import sys
import os

# Add the src directory to the path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import requests
import json

BASE_URL = "http://127.0.0.1:8000"


def test_chat_health():
    """Test chat health endpoint"""
    print("Testing chat health endpoint...")
    resp = requests.get(f"{BASE_URL}/api/chat/health")
    print(f"Status: {resp.status_code}")
    print(f"Response: {resp.json()}")
    assert resp.status_code == 200


def test_chat():
    """Test chat endpoint"""
    print("\nTesting chat endpoint...")
    data = {
        "message": "What is machine learning?",
        "use_rag": False,
        "n_results": 3
    }
    resp = requests.post(f"{BASE_URL}/api/chat", json=data)
    print(f"Status: {resp.status_code}")
    print(f"Response: {resp.json()}")
    assert resp.status_code == 200


def test_chat_with_rag():
    """Test chat endpoint with RAG"""
    print("\nTesting chat endpoint with RAG...")
    data = {
        "message": "Tell me about machine learning",
        "use_rag": True,
        "n_results": 2
    }
    resp = requests.post(f"{BASE_URL}/api/chat", json=data)
    print(f"Status: {resp.status_code}")
    print(f"Response: {resp.json()}")
    assert resp.status_code == 200


def main():
    """Run all tests"""
    print("=" * 50)
    print("Chat API Tests")
    print("=" * 50)
    
    results = []
    results.append(("Chat Health", test_chat_health()))
    results.append(("Chat", test_chat()))
    results.append(("Chat with RAG", test_chat_with_rag()))
    
    print("\n" + "=" * 50)
    print("Test Results:")
    print("=" * 50)
    for name, result in results:
        status = "PASS" if result else "FAIL"
        print(f"{name}: {status}")
    
    all_passed = all(r for _, r in results)
    print(f"\nOverall: {'All tests passed!' if all_passed else 'Some tests failed!'}")
    return all_passed


if __name__ == "__main__":
    main()
