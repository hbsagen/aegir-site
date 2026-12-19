#!/usr/bin/env python3
"""Import only the published synthetic mission observations for the public walkthrough."""
import argparse
from datetime import datetime
import json
from pathlib import Path
import re

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('observations', type=Path)
parser.add_argument('--output', type=Path, default=Path('docs/assets/rehearsal.js'))
args = parser.parse_args()
blocks = re.split(r'(?m)^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z)\n', args.observations.read_text())
frames = []
start = None
for stamp, body in zip(blocks[1::2], blocks[2::2]):
    time = datetime.fromisoformat(stamp.replace('Z', '+00:00'))
    if start is None:
        start = time
    def capture(pattern):
        found = re.search(pattern, body)
        if not found:
            raise ValueError(f'Missing observed field at {stamp}: {pattern}')
        return found.group(1)
    frames.append({
        'seconds': int((time - start).total_seconds()),
        'mode': capture(r'Mode: ([A-Z]+)'),
        'armed': bool(re.search(r'\| Armed\s*$', body, re.M)),
        'heading': int(capture(r'instruments\.heading[^\n]*\| (\d+)°')),
        'speed': float(capture(r'instruments\.speed \| ([\d,]+)').replace(',', '.')),
        'watts': int(capture(r'instruments\.draw[^\n]*?· (\d+) W')),
        'sequence': int(capture(r'missionProgress\.sequence \| Reported item index, (\d+)')),
        'complete': 'Mission engine reports completion' in body,
    })
if not frames or not frames[-1]['complete'] or frames[-1]['armed']:
    raise ValueError('Expected the completed and subsequently disarmed recorded test')
args.output.write_text('// Generated from recorded synthetic controller observations.\nwindow.aegirReplay = ' + json.dumps(frames, indent=2) + ';\n')
