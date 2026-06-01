"""
Logging configuration for Cogni Python Sidecar
"""

import logging
import sys
from pathlib import Path
from datetime import datetime
from typing import Optional


def setup_logging(
    log_level: str = "INFO",
    log_file: Optional[str] = None,
    log_format: Optional[str] = None
) -> logging.Logger:
    """
    Set up logging configuration
    
    Args:
        log_level: Logging level (DEBUG, INFO, WARNING, ERROR, CRITICAL)
        log_file: Path to log file (optional)
        log_format: Custom log format (optional)
    
    Returns:
        Configured logger instance
    """
    # Create logger
    logger = logging.getLogger("cogni")
    logger.setLevel(getattr(logging, log_level.upper(), logging.INFO))
    
    # Clear existing handlers
    logger.handlers = []
    
    # Default format
    if log_format is None:
        log_format = "%(asctime)s | %(levelname)-8s | %(name)s:%(funcName)s:%(lineno)d | %(message)s"
    
    formatter = logging.Formatter(
        log_format,
        datefmt="%Y-%m-%d %H:%M:%S"
    )
    
    # Console handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(logging.DEBUG)
    console_handler.setFormatter(formatter)
    logger.addHandler(console_handler)
    
    # File handler (if log_file is specified)
    if log_file:
        log_path = Path(log_file)
        log_path.parent.mkdir(parents=True, exist_ok=True)
        
        file_handler = logging.FileHandler(
            log_file,
            encoding="utf-8"
        )
        file_handler.setLevel(logging.DEBUG)
        file_handler.setFormatter(formatter)
        logger.addHandler(file_handler)
    
    return logger


def get_logger(name: str) -> logging.Logger:
    """
    Get a child logger
    
    Args:
        name: Logger name (usually module name)
    
    Returns:
        Child logger instance
    """
    return logging.getLogger(f"cogni.{name}")


class LoggerMixin:
    """Mixin class to add logging capabilities to any class"""
    
    @property
    def logger(self) -> logging.Logger:
        """Get logger for this class"""
        return get_logger(self.__class__.__name__)


# Performance logging helper
class PerformanceLogger:
    """Context manager for logging performance metrics"""
    
    def __init__(self, operation: str, logger: Optional[logging.Logger] = None):
        self.operation = operation
        self.logger = logger or get_logger("performance")
        self.start_time: Optional[float] = None
    
    def __enter__(self):
        import time
        self.start_time = time.time()
        self.logger.debug(f"Starting: {self.operation}")
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        import time
        if self.start_time:
            duration = time.time() - self.start_time
            if exc_type:
                self.logger.warning(
                    f"Failed: {self.operation} ({duration:.3f}s) - {exc_type.__name__}: {exc_val}"
                )
            else:
                self.logger.info(
                    f"Completed: {self.operation} ({duration:.3f}s)"
                )
        return False  # Don't suppress exceptions


# Usage examples:
# 
# # Basic usage
# from .core.logging import setup_logging, get_logger
# 
# # Setup logging at application start
# logger = setup_logging(log_level="INFO", log_file="logs/cogni.log")
# 
# # Get logger for a module
# logger = get_logger(__name__)
# logger.info("Application started")
# 
# # Performance logging
# with PerformanceLogger("database query"):
#     result = db.query(...)
