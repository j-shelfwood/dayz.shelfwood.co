"""Source PBOs for the item renderer (vanilla game PBOs, Deer Isle mod PBOs, JMC_EG copied from tesseract)."""
import glob, os
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = '/Users/shelfwood/Projects/dayz/deerisle-gear/raw'
PBOS = sorted(glob.glob(f'{RAW}/vanilla/*.pbo')) + sorted(glob.glob(f'{RAW}/*.pbo')) + sorted(glob.glob(f'{HERE}/work/raw/*.pbo'))
INDEX = f'{HERE}/work/pbo-index.json'
LOOKS = f'{HERE}/work/looks.json'
