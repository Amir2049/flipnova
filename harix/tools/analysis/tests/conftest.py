import os
import sys

# the analysis tools are scripts in the parent directory, not an installed package
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
