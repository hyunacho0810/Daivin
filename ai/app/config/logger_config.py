import logging
import os
from dotenv import load_dotenv

load_dotenv()

# --- Logger Configuration ---
# Configure the root logger
logger = logging.getLogger() # Get the root logger
log_level_str = os.getenv("LOG_LEVEL").upper()
log_level = getattr(logging, log_level_str, logging.INFO)
logger.setLevel(log_level)

# --- DEBUGGING: Confirm root logger level ---
print(f"DEBUG: Root logger level set to: {logging.getLevelName(logger.level)}")
# --- END DEBUGGING ---

formatter = logging.Formatter('%(asctime)s [%(levelname)s] [%(name)s] (%(filename)s:%(lineno)d) - %(message)s')
console_handler = logging.StreamHandler()
console_handler.setFormatter(formatter)
console_handler.setLevel(log_level) # Explicitly set handler level to match logger level

# Clear any existing handlers from the root logger to prevent duplicate logs
for handler in logger.handlers[:]:
    logger.removeHandler(handler)

# Add our configured handler
logger.addHandler(console_handler)

# Explicitly configure Celery's loggers to ensure DEBUG messages are processed
logging.getLogger('celery').setLevel(logging.DEBUG)
logging.getLogger('celery').propagate = True # Ensure messages propagate to the root logger

logging.getLogger('celery.worker').setLevel(logging.INFO) # Change to DEBUG
logging.getLogger('celery.worker').propagate = True

logging.getLogger('celery.bootsteps').setLevel(logging.INFO) # Change to DEBUG
logging.getLogger('celery.bootsteps').propagate = True

logging.getLogger('celery.task').setLevel(logging.DEBUG)
logging.getLogger('celery.task').propagate = True

# Add this to ensure celery.pool also logs DEBUG
logging.getLogger('celery.pool').setLevel(logging.DEBUG)
logging.getLogger('celery.pool').propagate = True
# --- End Logger Configuration ---