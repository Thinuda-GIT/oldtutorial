# oldtutorial

Make old Python machine learning code run with today's libraries. Paste the code or open the notebook, and see the reason for every change.

**[Try it](https://thinuda-git.github.io/oldtutorial/)**

![Old and new code next to each other, with the reason for each change](screenshot.png)

You follow a tutorial from 2017 and the third line stops with an error. You look it up, fix it, and the next line stops too. The tutorial is fine. The libraries changed.

oldtutorial knows about 1,600 of those changes:

- **Fixes the code.** Paste a script, or open a `.py` file or a whole notebook. You get the new version back, and a notebook keeps its text, pictures and cells.
- **Finds the quiet ones.** Some old code gives no error today, only a different result. `df['age'].fillna(0, inplace=True)` no longer changes the table, and `Conv2D(32, 3, 3)` builds another network. These get a yellow label.
- **Explains each change** in one sentence, with the version and year it happened.
- **Explains error messages.** Paste one and it tells you what it means.
- **Tells you when it cannot decide.** Some things are gone for good, such as the Boston housing data. It says what to use instead.

It covers NumPy, pandas, scikit-learn, SciPy, Matplotlib, seaborn, Keras, TensorFlow, statsmodels, imbalanced-learn, XGBoost, LightGBM, NLTK, OpenCV, Pillow and Python 2.

Your code stays on your device. The page has no server and uses no AI.

## Does it work?

I ran the example scripts that came with scikit-learn itself in 2016 and 2017, before and after. Scripts that need the internet are left out.

| | 2016 scripts, used to build it | 2017 scripts it had never seen |
|---|---|---|
| Stop with an error today | 123 | 18 |
| Run after oldtutorial | 89 | 9 |
| Still stop, with advice on what to do | 20 | 5 |
| Still stop, without advice | 14 | 4 |
| Worked before and broke | 0 of 53 | 0 of 19 |

So expect it to do most of the work, not always all of it. When a line still stops, paste the error message.

`check.py` runs another 850 short pieces of old and new code, before and after, with the real libraries.

## What it cannot do

- It reads your code but does not run it. Compare a few numbers with the tutorial before you trust the result.
- It does not know your data. If something depends on that, it says so.
- The TensorFlow rules follow the official list of names. I have not run them.
- The new code is for the library versions of 2026. Update yours first. The page shows the command.

## Work on it

Open `index.html` in a browser. There is nothing to install or build.

```
node --test
pip install -r samples/requirements.txt
python check.py
```

To add a change, add a line to `rules.js` and an example to `samples/lines.txt`.

## License

[MIT](LICENSE)
