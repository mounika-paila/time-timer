# TimeMaster – Timer & Stopwatch

A lightweight, responsive timer dashboard built with plain HTML, CSS, and vanilla JavaScript. It runs locally in your browser and needs no installation, backend, or internet connection.

## Run locally

Open `index.html` in a modern browser. You can also open the project folder in VS Code and use **Open with Live Server** if that extension is already installed; no extension is required.

## Features

- **Countdown:** Set hours, minutes, and seconds; start, pause, resume, or reset. The timer validates inputs, shows circular progress, and plays a completion tone.
- **Stopwatch:** Start, pause, and resume the elapsed clock; record lap times and reset the clock and lap history.
- **Pomodoro:** Focus sessions are 25 minutes, short breaks 5 minutes, and long breaks 15 minutes. Sessions advance automatically, with a long break after every four completed focus sessions.
- **Dashboard:** Switch between the three tools, view the current date and a time-of-day greeting, and mute or unmute sounds.
- **Responsive and accessible:** Dark theme adapts to mobile and desktop, with keyboard-accessible tabs and reduced-motion support.

## Timer accuracy

The clocks calculate remaining or elapsed time from system timestamps rather than counting interval callbacks. This keeps them accurate when the browser tab is inactive or updates are delayed. One shared interval refreshes the displays while any timer is running.

The completion tone is generated with the browser's built-in Web Audio API. Some browsers require a user gesture before audio can play.

## Project files

- `index.html` — page structure and controls
- `style.css` — responsive layout and theme
- `script.js` — timer state, display updates, and interactions

No external libraries or assets are used.
