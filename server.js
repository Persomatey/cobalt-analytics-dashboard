const express = require("express");
const fs = require("fs");
const app = express();
const PORT = 5000;

app.use(express.json());
app.use(express.static(".")); // serve HTML/JS files

const CSV_FILE = "data.csv";

// Get CSV content
app.get("/data", (req, res) => 
{
    fs.readFile(CSV_FILE, "utf8", (err, data) => 
    {
        if (err)
        {
            return res.status(500).send("Error reading CSV.");
        }

        res.send(data);
    });
});

// Add new row to CSV
app.post("/add", (req, res) => 
{
    const { Label, ID, Owner, Description } = req.body;

    if (!Label || !ID || !Owner) 
    {
        return res.status(400).send("Missing required fields.");
    }
    
    const row = `\n${Label},${ID},${Owner},${Description || ""}`;

    fs.appendFile(CSV_FILE, row, (err) => {
        if (err) 
        {
            return res.status(500).send("Error writing CSV.");
        }
        res.send("OK");
    });
});

// Overwrite CSV with new content
app.post("/overwrite", (req, res) =>
{
    let body = "";
    req.on("data", chunk => body += chunk);
    req.on("end", () =>
    {
        fs.writeFile(CSV_FILE, body, (err) =>
        {
            if (err) return res.status(500).send("Error writing CSV.");
            res.send("OK");
        });
    });
});

// Overwrite entire CSV with updated rows
app.post("/update", (req, res) =>
{
    const { rows } = req.body;

    const csvLines = ["label,id,owner,description"];
    rows.forEach(r => csvLines.push(r.join(",")));
    const csvText = csvLines.join("\n");

    fs.writeFile(CSV_FILE, csvText, (err) =>
    {
        if (err) return res.status(500).send("Error writing CSV.");
        res.send("OK");
    });
});

// Log  
app.listen(PORT, () => console.log(`Server running: http://127.0.0.1:${PORT}`));
