/*
* Copyright (c) AParovyshnaya 2020-2026
* 
* AParovyshnaya and theirs affiliates make no warranty of any kind
* with regard to this material. 
* 
* AParovyshnaya expressly disclaims all warranties as to the material, express, 
* and implied, including but not limited to the implied warranties of 
* merchantability, fitness for a particular purpose and non-infringement of third 
* party rights. 
* 
* In no event shall AParovyshnaya be liable to you or any other person for any damages, 
* including, without limitation, any direct, indirect, incidental or consequential 
* damages, expenses, lost profits, lost data or other damages arising out of the use, 
* misuse or inability to use the material and any derived software, even if AParovyshnaya, 
* their affiliate or an authorized dealer has been advised of the possibility of such damages. 
* 
*/

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const repoRoot = path.resolve(__dirname, "..");
const parseTestSource = fs.readFileSync(path.join(repoRoot, "js", "ParseTest.js"), "utf8");
const testsDataSource = fs.readFileSync(path.join(repoRoot, "js", "tests.js"), "utf8");

function createMockDom(search) {
    class MockElement {
        constructor(tagName) {
            this.tagName = tagName.toUpperCase();
            this.attributes = {};
            this.children = [];
            this.parentNode = null;
            this.style = {};
            this._textContent = "";
            this.value = "";
            this.onclick = null;
        }

        setAttribute(name, value) {
            const strVal = String(value);
            this.attributes[name] = strVal;
            if (name === "value") {
                this.value = strVal;
            }
        }

        getAttribute(name) {
            return Object.prototype.hasOwnProperty.call(this.attributes, name)
                ? this.attributes[name]
                : null;
        }

        get id() {
            return this.attributes.id || "";
        }

        set id(value) {
            this.attributes.id = String(value);
        }

        get className() {
            return this.attributes.class || "";
        }

        get textContent() {
            if (this.children.length === 0) {
                return this._textContent;
            }
            return this._textContent + this.children.map((c) => c.textContent).join("");
        }

        set textContent(value) {
            this.children = [];
            this._textContent = value == null ? "" : String(value);
        }

        appendChild(child) {
            child.parentNode = this;
            this.children.push(child);
            return child;
        }

        remove() {
            if (!this.parentNode) {
                return;
            }
            const idx = this.parentNode.children.indexOf(this);
            if (idx !== -1) {
                this.parentNode.children.splice(idx, 1);
            }
            this.parentNode = null;
        }
    }

    const body = new MockElement("body");
    const taskContainer = new MockElement("div");
    taskContainer.id = "task-container";
    const results = new MockElement("div");
    results.id = "results";
    const userResults = new MockElement("div");
    userResults.id = "user_results";
    const correctAnswers = new MockElement("div");
    correctAnswers.id = "correctAnswers";
    results.appendChild(userResults);
    results.appendChild(correctAnswers);

    const greetingOrWishes = new MockElement("div");
    greetingOrWishes.id = "greetingOrWishes";

    const button = new MockElement("input");
    button.id = "button";
    button.setAttribute("type", "button");

    body.appendChild(taskContainer);
    body.appendChild(results);
    body.appendChild(greetingOrWishes);
    body.appendChild(button);

    function walk(node, visitor) {
        for (const child of node.children) {
            const stop = visitor(child);
            if (stop) {
                return stop;
            }
            const nested = walk(child, visitor);
            if (nested) {
                return nested;
            }
        }
        return null;
    }

    const document = {
        createElement(tag) {
            return new MockElement(tag);
        },
        getElementById(id) {
            return walk(body, (el) => (el.id === id ? el : null));
        },
        getElementsByClassName(cls) {
            const matched = [];
            walk(body, (el) => {
                const classes = el.className.split(/\s+/).filter(Boolean);
                if (classes.includes(cls)) {
                    matched.push(el);
                }
                return null;
            });
            return matched;
        }
    };

    const window = {
        location: { search }
    };

    return { document, window, body };
}

function loadParseTestEnv(search, customData) {
    const { document, window } = createMockDom(search);
    const context = vm.createContext({
        document,
        window
    });
    if (customData) {
        context.data = customData;
    } else {
        vm.runInContext(testsDataSource + "\nthis.data = data;", context);
    }
    vm.runInContext(parseTestSource, context);
    return { context, document, window };
}

function collectLineTexts(container) {
    const lines = [""];
    for (const child of container.children) {
        if (child.tagName === "BR") {
            lines.push("");
        } else if (child.tagName === "INPUT") {
            lines[lines.length - 1] += `[${child.value}]`;
        } else {
            lines[lines.length - 1] += child.textContent;
        }
    }
    return lines;
}

test("канава (ditch) renders 6 lines without literal % markers", () => {
    const { context, document } = loadParseTestEnv("?ditch");
    context.passageTest(context.data);

    const container = document.getElementById("task-container");
    const brCount = container.children.filter((el) => el.tagName === "BR").length;
    assert.equal(brCount, 5);
    assert.equal(container.textContent.includes("%"), false);

    const lines = collectLineTexts(container).map((line) => line.trim());
    assert.equal(lines.length, 6);
    assert.match(lines[0], /^В к\[…\]наве.*к\[…\]рова,$/);
    assert.match(lines[1], /^К\[…\]рабль.*к\[…\]н\[…\]рейка,$/);
    assert.match(lines[5], /^Жили там, н\[…\] о\[…\]чём не\[…\]тужили\.$/);
});

test("канава (ditch) passes checking with 0 mistakes when all answers are correct", () => {
    const { context, document } = loadParseTestEnv("?ditch");
    context.passageTest(context.data);

    const answers = [
        "а", "а", "о", "т", "о", "о",
        "а", "з", "а", "а", "а", "о",
        "о", "о", "з", "о", "а", "а",
        "а", "е", "с", "в", " ", "о",
        "т", "о", "с", "о", "и", " ",
        " "
    ];
    const inputs = document.getElementsByClassName("orpho");
    assert.equal(inputs.length, answers.length);
    for (let i = 0; i < inputs.length; i++) {
        inputs[i].value = answers[i];
    }

    document.getElementById("button").onclick();

    assert.equal(document.getElementById("task-container"), null);
    assert.equal(document.getElementById("results"), null);
    assert.equal(document.getElementById("greetingOrWishes").textContent, "Молодец!Всё верно!");
});

test("канава (ditch) preserves line breaks in results when user makes a mistake", () => {
    const { context, document } = loadParseTestEnv("?ditch");
    context.passageTest(context.data);

    const answers = [
        "о", "а", "о", "т", "о", "о",
        "а", "з", "а", "а", "а", "о",
        "о", "о", "з", "о", "а", "а",
        "а", "е", "с", "в", " ", "о",
        "т", "о", "с", "о", "и", " ",
        " "
    ];
    const inputs = document.getElementsByClassName("orpho");
    for (let i = 0; i < inputs.length; i++) {
        inputs[i].value = answers[i];
    }

    document.getElementById("button").onclick();

    assert.equal(document.getElementById("greetingOrWishes").textContent, "");
    const userResults = document.getElementById("user_results");
    const correctAnswers = document.getElementById("correctAnswers");
    assert.equal(userResults.children.filter((el) => el.tagName === "BR").length, 5);
    assert.equal(correctAnswers.children.filter((el) => el.tagName === "BR").length, 5);

    const wrongLabels = userResults.children.filter((el) => el.className === "disastrous");
    const rightLabels = correctAnswers.children.filter((el) => el.className === "properly");
    assert.deepEqual(wrongLabels.map((el) => el.textContent), ["о"]);
    assert.deepEqual(rightLabels.map((el) => el.textContent), ["а"]);
});

test("poem with multiple newlines and blank stanza line in a single segment works end-to-end", () => {
    const customData = {
        data: [
            {
                name: "стих",
                id: "poem-test",
                grade: "5",
                letters: ["с"],
                full: "Первая строка,\nВторая строка.\n\nТретья строка!",
                test: "Первая строка,\nВторая строка.\n\nТретья <…>трока!"
            }
        ]
    };

    const { context, document } = loadParseTestEnv("?poem-test", customData);
    context.passageTest(context.data);

    const container = document.getElementById("task-container");
    assert.equal(container.children.filter((el) => el.tagName === "BR").length, 3);
    assert.deepEqual(collectLineTexts(container), [
        "Первая строка,",
        "Вторая строка.",
        "",
        "Третья […]трока!"
    ]);

    const inputs = document.getElementsByClassName("orpho");
    inputs[0].value = "с";
    document.getElementById("button").onclick();

    assert.equal(document.getElementById("greetingOrWishes").textContent, "Молодец!Всё верно!");
});

test("detects extra trailing characters when user input makes edited longer than full", () => {
    const customData = {
        data: [
            {
                name: "стих2",
                id: "poem-extra",
                grade: "5",
                letters: ["с"],
                full: "Строка 1\nСтрока 2",
                test: "Строка 1\nСтрока <…>"
            }
        ]
    };

    const { context, document } = loadParseTestEnv("?poem-extra", customData);
    context.passageTest(context.data);

    const inputs = document.getElementsByClassName("orpho");
    inputs[0].value = "22";
    document.getElementById("button").onclick();

    assert.equal(document.getElementById("greetingOrWishes").textContent, "");
    const userResults = document.getElementById("user_results");
    assert.equal(userResults.children.filter((el) => el.tagName === "BR").length, 1);
    const wrongLabels = userResults.children.filter((el) => el.className === "disastrous");
    assert.deepEqual(wrongLabels.map((el) => el.textContent), ["2"]);
});

test("regular single-line test continues to pass without line breaks", () => {
    const { context, document } = loadParseTestEnv("?agronomist");
    context.passageTest(context.data);

    const container = document.getElementById("task-container");
    assert.equal(container.children.filter((el) => el.tagName === "BR").length, 0);

    const answers = [
        "о", "а", "о", "А", "А", "и", "", "и", "о", "о", "н", "л", "а", "и", "е", "а", "о", "а"
    ];
    const inputs = document.getElementsByClassName("orpho");
    assert.equal(inputs.length, answers.length);
    for (let i = 0; i < inputs.length; i++) {
        inputs[i].value = answers[i];
    }

    document.getElementById("button").onclick();
    assert.equal(document.getElementById("greetingOrWishes").textContent, "Молодец!Всё верно!");
});
