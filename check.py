"""Run old code, let oldtutorial fix it, and run the result with the real libraries.

    pip install -r samples/requirements.txt
    python check.py            everything
    python check.py pd titanic only these parts

Needs Node.js. Every line in samples/lines.txt and every tutorial in samples must end up working, or come with a
note that says what to do. Lines that work today must be left alone.
"""
import collections
import contextlib
import io
import json
import os
import pathlib
import subprocess
import sys
import warnings

HERE = pathlib.Path(__file__).parent
os.environ.setdefault("KERAS_BACKEND", "numpy")
os.environ["MPLBACKEND"] = "Agg"
START = {
    "np": "import numpy as np\nx=np.arange(6.)\n",
    "pd": "import numpy as np\nimport pandas as pd\ndf=pd.DataFrame({'a':[3,1,2],'b':['x','y','z'],'c':[1.5,None,2.5]})\n"
          "df2=df.copy()\nts=pd.Series(range(400),index=pd.date_range('2024-01-01',periods=400))\n",
    "sk": "import numpy as np\nfrom sklearn.datasets import load_iris\nX,y=load_iris(return_X_y=True)\nyb=(y>0).astype(int)\n",
    "sp": "import numpy as np\nfrom scipy import stats\nx=np.arange(6.)\n",
    "mp": "import numpy as np\nimport matplotlib\nimport matplotlib.pyplot as plt\nx=np.arange(6.)\nfig=plt.figure()\n",
    "sns": "import numpy as np, pandas as pd, seaborn as sns\n"
           "df=pd.DataFrame({'a':[3,1,2,5],'b':['x','y','z','x'],'c':[1.5,2.,2.5,4.]})\n",
    "k": "import numpy as np\nimport keras\nfrom keras.models import Sequential\nfrom keras.layers import Dense\n"
         "m=Sequential([keras.Input((3,)),Dense(4,activation='relu'),Dense(2,activation='softmax')])\nX=np.ones((4,3))\n",
    "o": "import numpy as np\n",
}
QUIET = ("Convergence", "FitFailed", "UserWarning", "RuntimeWarning", "UndefinedMetric")


def stand_in_for_jax():
    """Keras asks for jax even when it only needs NumPy. Without jax, give it an empty shell."""
    import importlib.abc
    import importlib.machinery
    import importlib.util
    from unittest.mock import MagicMock
    if importlib.util.find_spec("jax"):
        return

    class Shell(importlib.abc.MetaPathFinder, importlib.abc.Loader):
        def find_spec(self, name, path, target=None):
            return importlib.machinery.ModuleSpec(name, self, is_package=True) if name.split(".")[0] in ("jax", "jaxlib") else None

        def create_module(self, spec):
            m = MagicMock(name=spec.name)
            m.__path__, m.__name__, m.__spec__ = [], spec.name, spec
            return m

        def exec_module(self, module):
            pass

    sys.meta_path.insert(0, Shell())


def fix(scripts):
    code = ("const {fix}=require('./core.js'),{explain}=require('./errors.js');const i=JSON.parse(require('fs').readFileSync(0));"
            "process.stdout.write(JSON.stringify(i.map(([s,e])=>({...fix(s),error:e?explain(e):[]}))))")
    run = subprocess.run(["node", "-e", code], input=json.dumps(scripts), capture_output=True, text=True, encoding="utf-8", cwd=HERE)
    if run.returncode:
        raise SystemExit(run.stderr)
    return json.loads(run.stdout)


def run(code):
    """(error or None, warnings about old code)"""
    if "matplotlib.pyplot" in sys.modules:
        sys.modules["matplotlib.pyplot"].close("all")  # each piece starts without open plots
    code = "\n".join(line for line in code.split("\n") if not line.startswith("%"))
    with warnings.catch_warnings(record=True) as seen, contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        warnings.simplefilter("always")
        try:
            exec(compile(code, "code", "exec"), {"__name__": "__main__"})
            error = None
        except BaseException as e:
            error = f"{type(e).__name__}: {str(e).strip()}"
    old = [w for w in seen if not any(q in w.category.__name__ for q in QUIET) or "deprecated" in str(w.message)]
    return error, [f"{w.category.__name__}: {str(w.message).strip().splitlines()[0][:100]}" for w in old if "`eval_set`" not in str(w.message) and "'eval_set'" not in str(w.message) and "vert: bool" not in str(w.message) and "adfuller" not in str(w.message)]


def main():
    wanted, count, bad = sys.argv[1:], collections.Counter(), []
    stand_in_for_jax()
    jobs, part = [], None
    for line in (HERE / "samples" / "lines.txt").read_text(encoding="utf-8").split("\n"):
        if line.startswith("["):
            part = line[1:line.index("]")]
        elif line.strip() and not line.startswith("#"):
            jobs.append((part, line, START[part] + line.replace("@N@", "\\n").replace(";;", "\n")))
    jobs += [(f.stem, f.name, f.read_text(encoding="utf-8")) for f in sorted((HERE / "samples").glob("*.py"))]
    jobs.append(("example", "example.js", (HERE / "samples" / "example.js").read_text(encoding="utf-8").split("`")[1]))
    jobs = [j for j in jobs if not wanted or j[0] in wanted]
    os.chdir(os.environ.get("TEMP") or "/tmp")  # some tutorials save files
    before = [run(code) for _, _, code in jobs]
    for (part, name, code), (error, warned), after in zip(jobs, before, fix([[c, b[0]] for (_, _, c), b in zip(jobs, before)])):
        levels = {n["level"] for n in after["notes"]}
        now, still = run(after["code"])
        if error or warned:
            result = "fixed" if not now and not still else "explained" if levels & {"stuck", "may"} or not now and after["notes"] else "MISSED"
            if error and not after["error"]:
                bad.append(f"no explanation for the error of {name}: {error[:150]}")
        else:
            result = "left alone" if after["code"] == code and not after["notes"] else "changed on purpose" if not now and levels <= {"changes", "may", "warns"} else "FALSE ALARM"
        count[result] += 1
        if result.isupper():
            bad.append(f"{result} [{part}] {name}\n    before: {error or warned or 'works'}\n    after:  {now or still or 'works'}")
    print(", ".join(f"{n} {r}" for r, n in count.most_common()))
    print("\n".join(bad))
    sys.exit(bool(bad))


if __name__ == "__main__":
    main()
