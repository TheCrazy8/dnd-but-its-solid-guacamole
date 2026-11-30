# Thereos Character Folio

## Run locally

Install Node.js 22 or newer and extract the ZIP. Open a terminal in the folder containing package.json and run `npm run dev`. Open http://localhost:3000 in your browser. The bundled build runs immediately without installing dependencies.

## Edit and rebuild

Edit the HTML, CSS, and JavaScript in dist/. The character builder is in build.js, the D&D Beyond importer is in imports.js, and the bundled campaign homebrew is in campaign.js. The server routes and 5etools catalog loader are in pack.mjs.

Stop the local server with Ctrl+C, run `npm run build`, then run `npm run dev` again. Building refreshes the catalog from 5etools and requires internet access. The generated Worker is dist/server/index.js.

Local characters are saved in the browser. To move a character from the hosted site to your local copy, export it under My characters and import the JSON locally.
