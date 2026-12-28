"""Workdir of the item renderer (inputs, models, pictures), the shared tools, and the source PBOs for the item renderer (vanilla game PBOs, Deer Isle mod PBOs, JMC_EG copied from tesseract)."""
import glob, os, sys
DAYZ = os.path.expanduser('~/Projects/dayz')
WORK = f'{DAYZ}/deerisle-items'
RAW = f'{DAYZ}/deerisle-gear/raw'
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'tools'))
PBOS = sorted(glob.glob(f'{RAW}/vanilla/*.pbo')) + sorted(glob.glob(f'{RAW}/*.pbo')) + sorted(glob.glob(f'{WORK}/work/raw/*.pbo'))
INDEX = f'{WORK}/work/pbo-index.json'
LOOKS = f'{WORK}/work/looks.json'
