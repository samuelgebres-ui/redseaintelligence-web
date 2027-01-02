"""Offline release checks. Run with python3 scripts/test_middle_east_control.py."""
import json
import unittest
from collections import Counter
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import build_middle_east_control_polygons as builder


class RegionalControl(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(builder.OUT.read_bytes())
        cls.features = cls.data['features']
        cls.props = [f['properties'] for f in cls.features]

    def test_reproducible(self):
        published = builder.OUT.read_bytes()
        self.assertLessEqual(len(published), 2500000)
        with TemporaryDirectory() as temp, patch.object(builder, 'OUT', Path(temp) / 'out'):
            builder.build()
            self.assertEqual(published, builder.OUT.read_bytes())

    def test_boundaries(self):
        self.assertEqual(Counter(p['country_iso'] for p in self.props),
                         dict(SYR=272, IRQ=101, LBN=26, ISR=6, PSE=8, IRN=31, PAK=163, AFG=34))
        for f in self.features:
            g = f['geometry']
            self.assertIn(g['type'], ('Polygon', 'MultiPolygon'))
            polygons = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
            self.assertTrue(polygons)
            for poly in polygons:
                for ring in poly:
                    self.assertGreaterEqual(len(ring), 4)
                    self.assertEqual(ring[0], ring[-1])
                    self.assertTrue(all(round(n, 3) == n for point in ring for n in point))

    def test_quarantine(self):
        for p in self.props:
            for record in [p, p.get('activity', p)]:
                if record['kind'] == 'control':
                    self.assertIn(record['grade'], ('A', 'B'))
                    self.assertEqual(record['corroboration_status'], 'verified_multi_source')
                    sources = record['source'].split(' / ')
                    self.assertGreaterEqual(len({self.data['sources'][s] for s in sources}), 2)
                if record['kind'] == 'claim':
                    self.assertIn(record['grade'], ('C', 'D'))
                    self.assertIs(record['counts_in_totals'], False)
                if any(k in record['actor_label'] for k in ('TTP', 'BLA ', 'ISKP', 'Hezbollah')):
                    self.assertEqual(record['kind'], 'claim')

    def test_strike_scope(self):
        strikes = {p['name']: p['strike_event'] for p in self.props if 'strike_event' in p}
        self.assertEqual(strikes, {k: 'ME27-IRN-' + v for k, v in builder.STRIKES.items()})
        self.assertTrue(all(p['kind'] != 'control' for p in self.props if p['country_iso'] == 'IRN'))


if __name__ == '__main__':
    unittest.main()
