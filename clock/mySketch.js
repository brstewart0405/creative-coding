// Time-of-day visualization: bouncing dots that snap into tally marks every minute
//
// A fixed pool of dots drifts and bounces around the canvas. Once a minute, on
// the minute, some of them snap into vertical tally marks: the current hour
// (0-23) on the left and the current minute (0-59) on the right. The marks hold
// for a while, then scatter back into drift. The time is shown only by counting
// marks. Numerals appear only when DEBUG_TIME is on.
//
// Tally marks are usually in groups of 5, presumably because we are used to 
// counting by 5s because of our fingers. But our 24-hour and 60-minute time
// system works better with 6. So, this design uses 6 for tally mark grouping,
// and it uses 6, 12, and 24 for various visualization choices.

// ---------- Canvas ----------

// set canvas size
let CANVAS_WIDTH = 800;
let CANVAS_HEIGHT = 600;
	

// Centering groups of tally marks for hours and minutes (hours on the left, minutes on the right.)
let HOUR_BLOCK_X = CANVAS_WIDTH * 0.25;
let MINUTE_BLOCK_X = CANVAS_WIDTH * 0.75;

//Tally layout:

let MARKS_PER_GROUP = 6; // decided to do groups of 6 instead of 5 because works better for time 
let DOTS_PER_MARK = 6; // use 6 here too
let GROUPS_PER_ROW = 2;
let MARKS_PER_ROW = MARKS_PER_GROUP * GROUPS_PER_ROW; // a full row is 12 hours or 12 minutes
let DOT_SPACING = 12; // vertical space between the dots in a mark (6/12/24 theme)
let MARK_PITCH = 24; // horizontal space between neighboring marks (6/12/24 theme)
let GROUP_GAP = 24; // extra horizontal space between groups (6/12/24 theme)
let ROW_PITCH = 120; // vertical space from the top of one row to the top of the next

// Dots:

// 23:59 needs the most marks (23 + 59). Sizing the pool for that moment means dots never
// have to be created or removed while the sketch runs. There are a few extra bouncers,
// just so the background always has some movement, even at 23:59.
let MAX_MARKS = 23 + 59;
let EXTRA_BOUNCERS = 24; // 6/12/24 theme
let DOT_COUNT = MAX_MARKS * DOTS_PER_MARK + EXTRA_BOUNCERS;
let DOT_MIN_DIAMETER = 6;
let DOT_MAX_DIAMETER = 8;

// Will prevent dots from standing still
let DRIFT_MIN_SPEED = 0.3;
let DRIFT_MAX_SPEED = 1.1;

// ---------- Snap timing, in seconds within each minute ----------

// 0 to SNAP_SECONDS: dots fly into place.
// SNAP_SECONDS to HOLD_END_SECOND: dots hold the tally marks.
// HOLD_END_SECOND to HOLD_END_SECOND + SCATTER_SECONDS: dots scatter.
let SNAP_SECONDS = 1;
let HOLD_END_SECOND = 20;
let SCATTER_SECONDS = 2;

// Colors:

let DOT_GRAY = 235;
let SPARE_HOLD_ALPHA = 40; // how faint spare dots get during a hold

// Debug (just to test timing of everything):

let DEBUG_TIME = false; // true: simulated clock and on-screen readout
let DEBUG_START_SECONDS = 23 * 3600 + 58 * 60 + 50; // simulated time of day when the sketch loads
let DEBUG_SPEED = 1; // simulated seconds per real second

let SECONDS_PER_DAY = 86400; //24 * 60 * 60

// Array of bouncing dots:
let bouncers = [];

function setup() {
	createCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);

	// create bouncer objects, similar to Practicing Movement code
	for (let b = 0; b < DOT_COUNT; b++) {

		// spread the bouncers around the canvas
		let x = random(width);
		let y = random(height);

		// random speed, but can't be zero
		// the random([-1, 1]) is random positive or negative
		let speedX = random(DRIFT_MIN_SPEED, DRIFT_MAX_SPEED) * random([-1, 1]);
		let speedY = random(DRIFT_MIN_SPEED, DRIFT_MAX_SPEED) * random([-1, 1]);

		// variation in dot size, just for a bit of visual interest
		let diameter = random(DOT_MIN_DIAMETER, DOT_MAX_DIAMETER);

		// new bouncer object
		let bouncer = {
			x : x,
			y : y,
			speedX : speedX,
			speedY : speedY,
			diameter: diameter,
			targetX: x,
			targetY: y
		};

		// add this new bouncer to the bouncers array
		bouncers.push(bouncer);
	}
}

function draw() {
	// Getting current time in seconds
	let now = secondsSinceMidnight(); 
	let hours = floor(now / 3600);
	let minutes = floor(now / 60) % 60;
	let amount = snapAmount(now % 60);

	// Hour marks take the first bouncers in the pool and minute marks take the next
	// ones. Any bouncers left over are spares. Hours run 0-23 so that morning and
	// evening look different.
	layoutTally(hours, HOUR_BLOCK_X, 0);
	layoutTally(minutes, MINUTE_BLOCK_X, hours * DOTS_PER_MARK);
	let assignedDots = (hours + minutes) * DOTS_PER_MARK;

	// Drift continues even during a hold, so each dot has somewhere new to
	// scatter to when it's released.
	for (let currentDot of bouncers) {
		moveDot(currentDot);
	}

	// Background color slowly changing throughout the day to mirror the sky outside
let palette = [
	color(8,8,8), //black 	
	color(98,191,237), // light blue
	]; //list of 2 colors for background

	let noonSeconds = SECONDS_PER_DAY / 2;	
	let colorBlend = 0;
	if (now < noonSeconds) {
		colorBlend = map(now, 0, noonSeconds, 0, 1); 
	} //first half of the day, black to light blue
	else {
		colorBlend = map(now, noonSeconds, SECONDS_PER_DAY, 1, 0);
	} //second half of the day, light blue to black
	
	background(lerpColor(palette[0], palette[1], colorBlend));
	noStroke();

	// Spares go first so they pass underneath the tally marks, and they fade so they make the tally marks hard to read 
	// At 00:00 every dot is a spare, so the whole field just dims and brightens.
	fill(DOT_GRAY, lerp(255, SPARE_HOLD_ALPHA, amount));
	for (let i = assignedDots; i < DOT_COUNT; i++) {
		circle(bouncers[i].x, bouncers[i].y, bouncers[i].diameter);
	}

	// Aesthetic movement to and from tally marks so that time doesn't just suddenly appear
	fill(DOT_GRAY);
	for (let i = 0; i < assignedDots; i++) {
		let currentDot = bouncers[i];
		circle(
			lerp(currentDot.x, currentDot.targetX, amount),
			lerp(currentDot.y, currentDot.targetY, amount),
			currentDot.diameter
		);
	}

	if (DEBUG_TIME === true) {
		drawDebugReadout(now);
	}
}

// Returns the time of day as seconds since midnight (0 up to 86400)
function secondsSinceMidnight() {
	if (DEBUG_TIME === true) {
		return (DEBUG_START_SECONDS + (millis() / 1000) * DEBUG_SPEED) % SECONDS_PER_DAY;
	}

	// fractional seconds for smoother snap to tally marks
	let clock = new Date();
	return (
		clock.getHours() * 3600 +
		clock.getMinutes() * 60 +
		clock.getSeconds() +
		clock.getMilliseconds() / 1000
	);
}


function snapAmount(secondOfMinute) {
	if (secondOfMinute < SNAP_SECONDS) {
		return easeOut(secondOfMinute / SNAP_SECONDS);
	} //transition from dots drifting to the snap
	if (secondOfMinute < HOLD_END_SECOND) {
		return 1;
	} //tally marks hold
	if (secondOfMinute < HOLD_END_SECOND + SCATTER_SECONDS) {
		return 1 - easeOut((secondOfMinute - HOLD_END_SECOND) / SCATTER_SECONDS);
	}//dots scatter back again
	return 0;
}

// Smooth movement to and from snap
function easeOut(progress) {
	return 1 - pow(1 - progress, 3);
}

// Layout for tally marks
function layoutTally(count, centerX, firstDot) {
	let rows = ceil(count / MARKS_PER_ROW);
	let markHeight = (DOTS_PER_MARK - 1) * DOT_SPACING;
	let blockHeight = (rows - 1) * ROW_PITCH + markHeight;
	let blockTop = (height - blockHeight) / 2;

	for (let mark = 0; mark < count; mark++) {
		let row = floor(mark / MARKS_PER_ROW);
		let column = mark % MARKS_PER_ROW;
		let marksInRow = min(MARKS_PER_ROW, count - row * MARKS_PER_ROW);
		let rowLeft = centerX - markX(marksInRow - 1) / 2;

		for (let dotInMark = 0; dotInMark < DOTS_PER_MARK; dotInMark++) {
			let currentDot = bouncers[firstDot + mark * DOTS_PER_MARK + dotInMark];
			currentDot.targetX = rowLeft + markX(column);
			currentDot.targetY = blockTop + row * ROW_PITCH + dotInMark * DOT_SPACING;
		}
	}
}

// Centering the tally marks per row
function markX(column) {
	return column * MARK_PITCH + floor(column / MARKS_PER_GROUP) * GROUP_GAP;
}

// Moves a dot along its drift path and bounces it off the canvas edges
function moveDot(currentDot) {
	let radius = currentDot.diameter / 2;
	currentDot.x += currentDot.speedX;
	currentDot.y += currentDot.speedY;

	if (currentDot.x < radius || currentDot.x > width - radius) {
		currentDot.x = constrain(currentDot.x, radius, width - radius);
		currentDot.speedX = -currentDot.speedX;
	}
	if (currentDot.y < radius || currentDot.y > height - radius) {
		currentDot.y = constrain(currentDot.y, radius, height - radius);
		currentDot.speedY = -currentDot.speedY;
	}
}

// Debug only: shows the simulated time with two-digit fields, never runs when DEBUG_TIME is false.
function drawDebugReadout(now) {
	let debugHours = makeDebugClockField(now / 3600);
	let debugMinutes = makeDebugClockField((now / 60) % 60);
	let debugSeconds = makeDebugClockField(now % 60);

	fill(255, 200, 0);
	textSize(14);
	textAlign(LEFT, TOP);
	text(`${debugHours}:${debugMinutes}:${debugSeconds}`, 8, 8);
}

// Returns a clock value as two digits, such as 09, dropping any fraction.
function makeDebugClockField(value) {
	return String(floor(value)).padStart(2, '0');
}