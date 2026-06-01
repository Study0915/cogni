"""
Run all tests for Cogni Python Sidecar
"""

import sys
import os
import pytest

# Add the src directory to the path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

def run_tests():
    """Run all tests"""
    print("=" * 60)
    print("Running Cogni Python Sidecar Tests")
    print("=" * 60)
    
    # Run pytest
    args = [
        "tests/",
        "-v",
        "--tb=short",
        "-x"  # Stop on first failure
    ]
    
    result = pytest.main(args)
    
    print("\n" + "=" * 60)
    if result == 0:
        print("All tests passed!")
    else:
        print(f"Tests failed with exit code: {result}")
    print("=" * 60)
    
    return result


if __name__ == "__main__":
    sys.exit(run_tests())
