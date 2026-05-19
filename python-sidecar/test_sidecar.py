"""
Test script for Cogni Python Sidecar
"""

import requests
import json

BASE_URL = "http://127.0.0.1:8000"


def test_health():
    """Test health endpoint"""
    print("Testing health endpoint...")
    try:
        resp = requests.get(f"{BASE_URL}/health")
        print(f"Status: {resp.status_code}")
        print(f"Response: {resp.json()}")
        return resp.status_code == 200
    except Exception as e:
        print(f"Error: {e}")
        return False


def test_greet():
    """Test greet endpoint"""
    print("\nTesting greet endpoint...")
    try:
        resp = requests.post(f"{BASE_URL}/api/greet", params={"name": "Test User"})
        print(f"Status: {resp.status_code}")
        print(f"Response: {resp.json()}")
        return resp.status_code == 200
    except Exception as e:
        print(f"Error: {e}")
        return False


def test_ingest():
    """Test ingest endpoint"""
    print("\nTesting ingest endpoint...")
    try:
        data = {
            "title": "Test Document",
            "content_type": "markdown",
            "content": "# Test\n\nThis is a test document.",
            "metadata": {"author": "Test"}
        }
        resp = requests.post(f"{BASE_URL}/api/ingest", json=data)
        print(f"Status: {resp.status_code}")
        print(f"Response: {resp.json()}")
        return resp.status_code == 200
    except Exception as e:
        print(f"Error: {e}")
        return False


def test_list_items():
    """Test list items endpoint"""
    print("\nTesting list items endpoint...")
    try:
        resp = requests.get(f"{BASE_URL}/api/items")
        print(f"Status: {resp.status_code}")
        print(f"Response: {resp.json()}")
        return resp.status_code == 200
    except Exception as e:
        print(f"Error: {e}")
        return False


def main():
    """Run all tests"""
    print("=" * 50)
    print("Cogni Python Sidecar Tests")
    print("=" * 50)
    
    results = []
    results.append(("Health", test_health()))
    results.append(("Greet", test_greet()))
    results.append(("Ingest", test_ingest()))
    results.append(("List Items", test_list_items()))
    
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
