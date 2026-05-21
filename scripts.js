let rows = [];
let headers = [];
const SHEET_ID = "1X2bV0Si1NuLbnNsKYA4YLEspyictJiLIUXZ9pPnzqQ0";
const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`;

function pullFromGoogleSheet()
{
    fetch(url)
        .then(res => 
		{
            if (!res.ok) 
			{
				throw new Error("Failed to fetch Google Sheet");
			}

            return res.text();
        })
        .then(csvText => 
		{
            return fetch("/overwrite",
            {
                method: "POST",
                headers: { "Content-Type": "text/plain" },
                body: csvText
            });
        })
        .then(res => 
		{
            if (!res.ok) 
			{
				throw new Error("Failed to overwrite local CSV");
			}

            fetchData();
        })
        .catch(err => alert(err));
}

function displayCSV() 
{
	const table = document.createElement("table");

	// Header
	const headerRow = document.createElement("tr");
	
	headers.forEach(h => 
	{
		const th = document.createElement("th");
		th.textContent = h;
		headerRow.appendChild(th);
	});

	table.appendChild(headerRow);

	// Duplicate detection
	const labelCount = {};

	// Get filter values
	const analyticFilter = document.getElementById("analyticFilter")?.value.toLowerCase() || "";
	const uuidFilter = document.getElementById("uuidFilter")?.value.toLowerCase() || "";
	const usernameFilter = document.getElementById("usernameFilter")?.value.toLowerCase() || "";
	const platformFilter = document.getElementById("platformFilter")?.value.toLowerCase() || "";

	// Apply filters
	const filteredRows = rows.filter(r => 
	{
		const analytic = (r[0] || "").toLowerCase();
		const uuid = (r[2] || "").toString().toLowerCase();
		const username = (r[3] || "").toLowerCase();
		const platform = (r[4] || "").toLowerCase();

		return (
			analytic.includes(analyticFilter) &&
			uuid.includes(uuidFilter) &&
			username.includes(usernameFilter) &&
			platform.includes(platformFilter) 
		);
	});

	filteredRows.forEach(r => 
	{
		const label = (r[0] || "").toLowerCase();
		labelCount[label] = (labelCount[label] || 0) + 1;
	});

	// Rows
	filteredRows.forEach((r, i) => 
	{
		const tr = document.createElement("tr");
		const normalizedLabel = (r[0] || "").toLowerCase();

		if (labelCount[normalizedLabel] > 1) 
		{
			tr.classList.add("duplicate");
		}

		r.forEach((cell, j) => 
		{
			const td = document.createElement("td");
			td.textContent = cell || "—";
			tr.appendChild(td);
		});

		table.appendChild(tr);
	});

	// Summary table 
	const summaryTable = document.createElement("table");
	summaryTable.style.marginTop = "20px";

	const summaryRow = document.createElement("tr");
	const summaryCell = document.createElement("td");
	summaryCell.textContent = `Showing ${filteredRows.length} of ${rows.length} items`;
	summaryCell.style.fontWeight = "bold";
	summaryCell.style.padding = "10px";

	summaryRow.appendChild(summaryCell);
	summaryTable.appendChild(summaryRow);

	// Output
	const out = document.getElementById("output");
	out.innerHTML = "";
	out.appendChild(table);
	out.appendChild(summaryTable);
}

function capitalize(str) 
{
	return str.charAt(0).toUpperCase() + str.slice(1);
}

function getTotalItemCount()
{
    return rows.length;
}

// Display start logic 
function fetchData()
{
	fetch("/data.csv")
		.then(res => res.text())
		.then(text => 
		{
			const lines = text.split(/\r?\n/).filter(line => line.trim());
			headers = lines[0].split(",").map(h => capitalize(h.trim()));
			rows = lines.slice(1).map(l => l.split(",").map(c => c.trim()));
			displayCSV();
			displayStats(); 
		});

}

function displayStats()
{
	const str = `<b>Total item count:</b> ${getTotalItemCount()}<br><br>`; 

	document.getElementById("statsPanel").innerHTML =  str; 
}

fetchData(); 