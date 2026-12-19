"""Export a Python agent's static call graph without importing or executing it.

This is evidence of source-level calls, not runtime order or data transmission.
Pass --model-call for dependency-injected model callbacks such as on_model.
The exported JSON contains symbols and source locations, never code bodies.
"""
from __future__ import annotations
import argparse
import ast
import hashlib
import json
from pathlib import Path


def dotted(node):
    if isinstance(node, ast.Name):
        return node.id
    if isinstance(node, ast.Attribute):
        prefix = dotted(node.value)
        return prefix + '.' + node.attr if prefix else None
    return None


class Definitions(ast.NodeVisitor):
    def __init__(self):
        self.scope = []
        self.functions = {}

    def visit_ClassDef(self, node):
        self.scope.append(node.name)
        for item in node.body:
            self.visit(item)
        self.scope.pop()

    def visit_FunctionDef(self, node):
        name = '.'.join(self.scope + [node.name])
        self.functions[name] = node
        self.scope.append(node.name)
        for item in node.body:
            self.visit(item)
        self.scope.pop()

    visit_AsyncFunctionDef = visit_FunctionDef


class Calls(ast.NodeVisitor):
    def __init__(self):
        self.calls = []

    def visit_Call(self, node):
        self.calls.append((dotted(node.func), node.lineno))
        self.generic_visit(node)

    def visit_FunctionDef(self, node):
        pass  # A nested function has its own caller, not its parent's caller.

    visit_AsyncFunctionDef = visit_FunctionDef

    def visit_ClassDef(self, node):
        pass


def export_structure(source: Path, entry: str, model_calls=(), name=None):
    data = source.read_bytes()
    tree = ast.parse(data.decode('utf-8-sig'), filename=source.name)
    definitions = Definitions()
    definitions.visit(tree)
    functions = definitions.functions
    if entry not in functions:
        matches = [key for key in functions if key.rsplit('.', 1)[-1] == entry]
        if len(matches) != 1:
            raise ValueError('Select an unambiguous function or Class.method with --entry')
        entry = matches[0]

    def resolve(caller, called):
        if called.startswith(('self.', 'cls.')):
            called = called.split('.', 1)[1]
        scope = caller.split('.')
        for depth in range(len(scope), -1, -1):
            key = '.'.join(scope[:depth] + [called])
            if key in functions:
                return key
        return None

    queue, visited, edges, unresolved = [entry], set(), set(), set()
    model_lines = []
    while queue:
        caller = queue.pop(0)
        if caller in visited:
            continue
        visited.add(caller)
        calls = Calls()
        for statement in functions[caller].body:
            calls.visit(statement)
        for called, line in calls.calls:
            if called and (called in model_calls or called.endswith('.responses.create')):
                model_lines.append(line)
                edges.add((caller, 'external_model'))
                continue
            target = resolve(caller, called) if called else None
            if target:
                edges.add((caller, target))
                queue.append(target)
            else:
                unresolved.add(called or '<dynamic call>')
    if not model_lines:
        raise ValueError('No model boundary found. Specify its callback with --model-call; no Model node is invented.')
    if len(visited) > 59:
        raise ValueError('Graph exceeds 60 nodes; select a narrower --entry')
    ids = {key: 'fn_' + key for key in visited}
    ids['external_model'] = 'model'
    nodes = [{'id': ids[key], 'label': key, 'kind': 'function',
              'source': {'file': source.name, 'line': functions[key].lineno, 'symbol': key}}
             for key in sorted(visited)]
    nodes.append({'id': 'model', 'label': 'Model', 'kind': 'model',
                  'source': {'file': source.name, 'line': min(model_lines), 'symbol': 'model boundary'}})
    return {'version': '1', 'name': name or source.stem, 'origin': 'static', 'nodes': nodes,
            'edges': [{'source': ids[a], 'target': ids[b], 'kind': 'static', 'label': 'calls'}
                      for a, b in sorted(edges)],
            'evidence': {'file': source.name, 'sha256': hashlib.sha256(data).hexdigest(),
                         'entry': entry, 'unresolved': sorted(unresolved)}}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, required=True)
    parser.add_argument('--entry', required=True)
    parser.add_argument('--model-call', action='append', default=[])
    parser.add_argument('--name')
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    graph = export_structure(args.source, args.entry, args.model_call, args.name)
    args.output.write_text(json.dumps(graph, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({'nodes': len(graph['nodes']), 'edges': len(graph['edges']), 'origin': 'static'}))


if __name__ == '__main__':
    main()
