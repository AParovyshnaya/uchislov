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

/**
 * Генерирует тест, проверяет тест и генерирует результаты
 * @param {*} data - словарь с массивом тестов
 */
function passageTest(data) {
    let scope = data.data;
    let [full, orpho] = giveData(scope);
    parseTest(orpho);
    let button = document.getElementById("button");
    button.onclick = function () {
        button.remove();
        checking(full);
    };
}

/**
 * @param {*} scope - Массив объектов, каждый объект имеет две версии
 * @returns Два варианта теста: один с орфограммами, а другой полный
 */
function giveData(scope) {
    let id = window.location.search.substring(1);
    for (let test of scope) {
        if (test.id == id) {
            let full = test.full;
            let orpho = test.test;
            return [full, orpho];
        }
    }
}
/**
 * Разбирает тест на кусочки и генерирует его
 * @param {} test - Вариант теста с орфорграммами
 */
function parseTest(test) {
    let rightStaple = -1;
    let text;
    while (rightStaple < test.lastIndexOf('>')) {
        let leftStaple = test.indexOf(`<`, rightStaple);
        text = test.substring(rightStaple + 1, leftStaple);
        generateTest(text, false);
        rightStaple = test.indexOf(`>`, leftStaple);
        text = test.substring(leftStaple + 1, rightStaple);
        generateTest(text, true);
    }
    text = test.substring(rightStaple + 1);
    generateTest(text, false);
}
/**
 * Генерирует тест, в котором можно работать
 * @param {} target - Место генерации
 * @param {string} - Строчка, которую генерируют
 * @param {boolean} - будет инпутом или текстом
 */
function generateTest(segment, isInput) {
    let target = document.getElementById("task-container");
    if (isInput) {
        let piece = document.createElement("input");
        piece.setAttribute("class", "test_part orpho");
        piece.setAttribute("value", segment);
        piece.setAttribute("title", "Здесь надо напечатать необходимую букву или пробел. Троеточие уберётся автоматически.");
        piece.style.width = segment.length * 20 + 'px';
        target.appendChild(piece);
    } else {
        appendTextWithLineBreaks(segment, target);
    }
}

/**
 * Добавляет текстовый фрагмент с разбиением по строкам
 * @param {string} text - исходный фрагмент текста
 * @param {*} target - контейнер, в который добавляются элементы
 */
function appendTextWithLineBreaks(text, target) {
    let lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
        if (i > 0) {
            let lineBreak = document.createElement("br");
            lineBreak.setAttribute("class", "test_part");
            target.appendChild(lineBreak);
        }
        if (lines[i].length > 0) {
            let piece = document.createElement("label");
            piece.setAttribute("class", "test_part normal_words");
            piece.textContent = lines[i];
            target.appendChild(piece);
        }
    }
}

/**
 * Добавляет один символ результата или перенос строки в контейнер результатов
 * @param {*} target - контейнер результатов
 * @param {string} symbol - символ для отображения
 * @param {string} className - CSS-класс элемента label
 */
function appendResultSymbol(target, symbol, className) {
    if (symbol === "\n") {
        target.appendChild(document.createElement("br"));
        return;
    }
    let label = document.createElement("label");
    label.setAttribute("class", className);
    label.textContent = symbol;
    target.appendChild(label);
}

/**
 * Генерирует результаты
 * @param {*} usersLetter - вариант пользователя
 * @param {*} correctLetter - правильный вариант
 * @param {*} isInvalid - правильный у пользователя в этом месте символ или нет
 */
function generateResults(usersLetter, correctLetter, isInvalid) {
    let usersTarget = document.getElementById("user_results");
    let answersTarget = document.getElementById("correctAnswers");
    appendResultSymbol(usersTarget, usersLetter, isInvalid ? "disastrous" : "normal");
    appendResultSymbol(answersTarget, correctLetter, isInvalid ? "properly" : "normal");
}
/**
 * Создаёт описание к результатам
 * @param {*} target - место, где появится
 * @param {string} content - что будет написано внутри
 */
function addDescription(target, content) {
    let description = document.createElement("p");
    description.textContent = content;
    description.setAttribute("class", "description");
    target.appendChild(description);
}
/**
 * Проверка теста (включая генерацию текста результатов
 * @param {string} correct - Правильный вариант написания теста
 */
function checking(correct) {
    addDescription(document.getElementById("user_results"), "Что написали вы:");
    addDescription(document.getElementById("correctAnswers"), "Как надо:");
    greeting(comparison(takeData(), correct));
    deleteTest();
}
/**
 * Удаляет тест, в котором работал пользователь
 */
function deleteTest() {
    let target = document.getElementById("task-container");
    target.remove();
}
/**
 * Берёт введёные данные от пользователя
 */
function takeData() {
    let sourses = document.getElementsByClassName("test_part");
    let edited = ``;
    for (let sourse of sourses) {
        let tagName = sourse.tagName.toLowerCase();
        if (tagName == "label") {
            edited += sourse.textContent;
        } else if (tagName == "br") {
            edited += "\n";
        } else {
            edited += sourse.value;
        }
    }
    return(deleteThreeDots(edited));
}
/**
 * Удаляет все троеточия
 * @param {string} test  - взятая от пользователя строка
 */
function deleteThreeDots(test) {
    let good = "";
    good = test.replace(/…/g,'');
    return(good);
}
/**
 * Сравнивает символы и говорит, насколько правильный вариант теста у пользователя
 * @param {*} edited - вариант теста от пользователя
 * @param {*} full - правильный вариант
 */
function comparison(edited, full) {
    edited = edited.replace(/\r\n/g, "\n");
    full = full.replace(/\r\n/g, "\n");
    let index = 0;
    let mistake = 0;
    let test;
    if (edited.length > full.length) {
        test = edited;
    } else {
        test = full;
    }
    while (index < test.length) {
        let correctLetter = full.substring(index, index + 1);
        let usersLetter = edited.substring(index, index + 1);
        if (usersLetter == correctLetter) {
            generateResults(usersLetter, correctLetter, false);
        } else {
            generateResults(usersLetter, correctLetter, true);
            mistake += 1;
        }
        index += 1;
    }
    return mistake;
}
/**
 * Если ошибок нет, то говорит пользователю, что он молодец
 * @param {*} mistake количество ошибок пользователя
 */
function greeting(mistake) {
    if (mistake == 0) {
        let greeting = document.createElement("p");
        let plaseForGreeting = document.getElementById("greetingOrWishes");
        let deleteResults = document.getElementById("results");
        greeting.textContent = "Молодец!Всё верно!";
        deleteResults.remove();
        plaseForGreeting.appendChild(greeting);
    }
}
