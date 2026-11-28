import importlib.util
import json
import random
import sys
import time
from pathlib import Path

source, topic, output = sys.argv[1:4]
rng = random.Random(sys.argv[4] if len(sys.argv) > 4 else "PRACTICE")
spec = importlib.util.spec_from_file_location("solution", source)
solution = importlib.util.module_from_spec(spec)
spec.loader.exec_module(solution)
cases = json.loads(Path(__file__).with_name("tasks.json").read_text(encoding="utf8"))[topic]["tests"]
def hidden_case(index):
    n = rng.randint(100, 100000)
    word = f"task{n}"
    if topic == "py-basics":
        return n, n * 9 / 5 + 32
    if topic == "py-conditions":
        value = [n, -n, 0][index % 3]
        return value, "positive" if value > 0 else "negative" if value < 0 else "zero"
    if topic == "py-loops":
        values = rng.sample(range(-500, 500), 20)
        return values, sum(v for v in values if v % 2 == 0)
    if topic == "py-maps":
        return [word, word.upper(), word], {word: 2, word.upper(): 1}
    if topic == "py-sql":
        return [word, word.upper(), word], [word.upper(), word]
    if topic == "py-intervals":
        return [[n+6,n+9],[n+2,n+4],[n,n+2]], [[n,n+4],[n+6,n+9]]
    if topic == "py-graphs":
        graph = {str(n+i): [str(n+i-1)] for i in range(1, 1100)}
        graph[str(n)] = [str(n+1099)] if index % 2 else []
        return graph, index % 2 == 0
    raise ValueError("Unknown topic")


def matches(actual, expected):
    if isinstance(expected, bool) or isinstance(actual, bool):
        return type(actual) is type(expected) and actual == expected
    if isinstance(expected, list):
        return isinstance(actual, list) and len(actual) == len(expected) and all(
            matches(a, b) for a, b in zip(actual, expected))
    if isinstance(expected, dict):
        return isinstance(actual, dict) and actual.keys() == expected.keys() and all(
            matches(actual[k], v) for k, v in expected.items())
    if isinstance(actual, (float, int)) and isinstance(expected, (float, int)):
        return abs(actual - expected) < 1e-8
    return actual == expected


passed = 0
start = time.perf_counter()
for index, case in enumerate(cases, 1):
    try:
        for value, expected in [(case["input"], case["expected"]), hidden_case(index)]:
            if not matches(solution.solve(value), expected):
                raise ValueError("Unexpected result")
        passed += 1
        print("PASS", index)
    except Exception as error:
        print("FAIL", index, error)
Path(output).write_text(json.dumps(dict(passed=passed, runtime=(time.perf_counter()-start)*1000)))
