import json
import tempfile
import unittest
from pathlib import Path
from export_agent_structure import export_structure


class StaticStructureTest(unittest.TestCase):
    def test_nested_callbacks_are_attributed_to_their_own_function_without_execution(self):
        with tempfile.TemporaryDirectory() as folder:
            p = Path(folder) / 'harness.py'
            p.write_text('raise RuntimeError("do not execute")\ndef context():\n return "private content"\ndef run(on_model):\n def ask():\n  return on_model(context())\n return ask()\n', encoding='utf-8')
            graph = export_structure(p, 'run', ['on_model'])
            edges = {(e['source'], e['target']) for e in graph['edges']}
            self.assertIn(('fn_run', 'fn_run.ask'), edges)
            self.assertIn(('fn_run.ask', 'model'), edges)
            self.assertNotIn(('fn_run', 'model'), edges)
            self.assertNotIn('private content', json.dumps(graph))
            self.assertEqual(graph, export_structure(p, 'run', ['on_model']))

    def test_no_model_is_invented(self):
        with tempfile.TemporaryDirectory() as folder:
            p = Path(folder) / 'simple.py'
            p.write_text('def run():\n return 1\n', encoding='utf-8')
            with self.assertRaises(ValueError):
                export_structure(p, 'run')

    def test_dynamic_calls_remain_unresolved(self):
        with tempfile.TemporaryDirectory() as folder:
            p = Path(folder) / 'dynamic.py'
            p.write_text('def run(client):\n factory()()\n return client.responses.create()\n', encoding='utf-8')
            graph = export_structure(p, 'run')
            self.assertIn('<dynamic call>', graph['evidence']['unresolved'])
            self.assertEqual(graph['origin'], 'static')


if __name__ == '__main__':
    unittest.main()
