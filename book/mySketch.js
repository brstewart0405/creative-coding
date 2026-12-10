// FORGOTTEN: a book that loses its memory as it goes.
// Early pages are crisp; letters and words drop out and fade later on.
// Nothing is deleted: forgotten letters become "ghost" characters and forgotten
// words become faint spans. The Remember button shows them again in red.

const TARGET_WORDS = 52000;
const SENTENCES_PER_PARAGRAPH = 6;
const PARAGRAPHS_PER_CHAPTER = 40;

let txt1, txt2, markov;

function preload() {
	txt1 = loadStrings("ForgetMeNot.txt");
	txt2 = loadStrings("SoWellRemembered.txt");
}

function generateText(n) {
	let r = markov.generate(n);
	return Array.isArray(r) ? r.join(" ") : r;
}

function setup() {
	noLoop();
	noCanvas();

	markov = RiTa.markov(4);
	markov.addText(txt1.join(" "));
	markov.addText(txt2.join(" "));

	let paragraphs = [];
	let wordCount = 0;
	while (wordCount < TARGET_WORDS) {
		let para = generateText(SENTENCES_PER_PARAGRAPH);
		paragraphs.push(para);
		wordCount += para.split(/\s+/).length;
	}

	createElement("h1", "Forgotten");
	createElement("subtitle", "a novel, remembered less on every page");

	let total = paragraphs.length;
	for (let i = 0; i < total; i++) {
		let decay = pow(i / total, 1.6); // 0 = perfect memory, 1 = nothing left

		if (i % PARAGRAPHS_PER_CHAPTER === 0) {
			let title = markov.generate({ numSentences: 1 })[0]
				.split(" ").slice(0, 4).join(" ");
			createElement("h2", decayText(title, decay * 0.6));
		}

		let p = createP(decayText(paragraphs[i], decay));
		p.style("opacity", nf(1 - decay * 0.5, 1, 2));
	}

	window.PagedPolyfill.preview().then(addRememberButton);
}

function decayText(text, decay) {
	let out = [];
	let ghostRun = [];

	function flushGhosts() {
		if (ghostRun.length > 0) {
			out.push('<span class="gw">' + ghostRun.join(" ") + "</span>");
			ghostRun = [];
		}
	}

	for (let w of text.split(" ")) {
		if (random() < decay * 0.9) {
			ghostRun.push(w);
		} else {
			flushGhosts();
			let chars = w.split("").map(c =>
				(/[a-zA-Z]/.test(c) && random() < decay * 0.5)
					? '<span class="gc" data-o="' + c + '"></span>'
					: c
			);
			out.push(chars.join(""));
		}
	}
	flushGhosts();
	return out.join(" ");
}

function addRememberButton() {
	let b = document.createElement("button");
	b.id = "remember";
	b.textContent = "Remember";
	b.setAttribute("aria-pressed", "false");
	b.onclick = () => {
		let on = document.body.classList.toggle("remembered");
		b.textContent = on ? "Forget again" : "Remember";
		b.setAttribute("aria-pressed", on);
	};
	document.body.appendChild(b);
}

function draw() {}
