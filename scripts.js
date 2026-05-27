let rows = [];
let headers = [];

let graphData = [];

let sessionPoints = [];
let originPoints = [];

let chart;

const columnSpacer = 30; 
const SHEET_ID = "1X2bV0Si1NuLbnNsKYA4YLEspyictJiLIUXZ9pPnzqQ0";
const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`;

async function pullFromGoogleSheet()
{
    const res = await fetch(url);

    if (!res.ok)
        throw new Error("Failed to fetch Google Sheet");

    const csvText = await res.text();

    const postRes = await fetch("/overwrite",
    {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: csvText
    });

    if (!postRes.ok)
        throw new Error("Failed to overwrite local CSV");

    return true;
}

function displayCSV(columnWidths) 
{
	const table = document.createElement("table");

	// Header
	const headerRow = document.createElement("tr");
	
	let i = 0; 

	headers.forEach(h => 
	{
		const th = document.createElement("th");
		th.textContent = h;
		

		const columnsIncludedInEveryAnalytic = 5; 
		const defaultSizeForExtraColumns = 1; 

		th.style.width = `${(i > columnsIncludedInEveryAnalytic-1) ? defaultSizeForExtraColumns : columnWidths[i] + columnSpacer}px`;
		th.style.minWidth = `${(i > columnsIncludedInEveryAnalytic-1) ? defaultSizeForExtraColumns : columnWidths[i] + columnSpacer}px`;
		th.style.maxWidth = `${(i > columnsIncludedInEveryAnalytic-1) ? defaultSizeForExtraColumns : columnWidths[i++] + columnSpacer}px`;

		headerRow.appendChild(th);
	});

	table.appendChild(headerRow);

	// Duplicate detection
	const labelCount = {};

	// Get filter values
	const analyticFilter = document.getElementById("analyticFilter")?.value.toLowerCase() || "";
	const timestampFilter = document.getElementById("timestampFilter")?.value.toLowerCase() || "";
	const uuidFilter = document.getElementById("uuidFilter")?.value.toLowerCase() || "";
	const usernameFilter = document.getElementById("usernameFilter")?.value.toLowerCase() || "";
	const platformFilter = document.getElementById("platformFilter")?.value.toLowerCase() || "";

	// Apply filters
	const filteredRows = rows.filter(r => 
	{
		const analytic = (r[0] || "").toLowerCase();
		const timestamp = (r[1] || "").toLowerCase();
		const uuid = (r[2] || "").toString().toLowerCase();
		const username = (r[3] || "").toLowerCase();
		const platform = (r[4] || "").toLowerCase();

		return (
			analytic.includes(analyticFilter) &&
			timestamp.includes(timestampFilter) &&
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

			if (columnWidths && columnWidths[j])
			{
				td.style.width = `${columnWidths[j]}px`;
				td.style.minWidth = `${columnWidths[j]}px`;
				td.style.maxWidth = `${columnWidths[j]}px`;
			}

			tr.appendChild(td);
		});

		table.appendChild(tr);
	});

	// Summary table 
	const summaryTable = document.createElement("table");
	const summaryRow = document.createElement("tr");
	const summaryCell = document.createElement("td");

	summaryCell.textContent = `Showing ${filteredRows.length} of ${rows.length} items`;
	summaryCell.style.fontWeight = "bold";

	summaryRow.appendChild(summaryCell);
	summaryTable.appendChild(summaryRow);

	// Output
	const out = document.getElementById("output");
	out.innerHTML = "";

	out.appendChild(summaryTable);
	out.appendChild(table);
}

function displayFilteredCSV(filter, fieldCount, replacedHeaders, columnWidths)
{
	const table = document.createElement("table");

	// HEADER
	const headerRow = document.createElement("tr");

	const modifiedHeaders = [...headers.slice(0, fieldCount)];
	const platformIndex = modifiedHeaders.indexOf("platform");

	if (platformIndex !== -1)
	{
		for (let i = platformIndex + 1; i < modifiedHeaders.length; i++)
		{
			if (!modifiedHeaders[i] || modifiedHeaders[i].trim() === "")
			{
				const replacementIndex = i - (platformIndex + 1);

				if (replacementIndex < replacedHeaders.length)
				{
					modifiedHeaders[i] = replacedHeaders[replacementIndex];
				}
			}
		}
	}

	modifiedHeaders.forEach((h, i) =>
	{
		const th = document.createElement("th");

		th.textContent = `${i}: '${h}'` || "—";

		if (columnWidths && columnWidths[i])
		{
			th.style.width = `${columnWidths[i] + columnSpacer}px`;
			th.style.minWidth = `${columnWidths[i] + columnSpacer}px`;
			th.style.maxWidth = `${columnWidths[i] + columnSpacer}px`;
		}

		headerRow.appendChild(th);
	});

	table.appendChild(headerRow);

	// FILTER BUILDING
	const filters = [
		document.getElementById("analyticFilter")?.value.toLowerCase() || "",
		document.getElementById("timestampFilter")?.value.toLowerCase() || "",
		document.getElementById("uuidFilter")?.value.toLowerCase() || "",
		document.getElementById("usernameFilter")?.value.toLowerCase() || "",
		document.getElementById("platformFilter")?.value.toLowerCase() || ""
	];

	// Add dynamic extra filters (if any)
	const extraCount = fieldCount - 5;

	for (let i = 0; i < extraCount; i++)
	{
		filters.push(
			document.getElementById(`extraFilter${i}`)?.value.toLowerCase() || ""
		);
	}

	// APPLY FILTERS
	const filteredRows = rows.filter(r =>
	{
		return r.slice(0, fieldCount).every((cell, i) =>
		{
			const value = (cell || "").toString().toLowerCase();
			const filterValue = filters[i] || "";

			return value.includes(filterValue);
		});
	});

	// DUPLICATE DETECTION
	const labelCount = {};

	filteredRows.forEach(r =>
	{
		const label = (r[0] || "").toLowerCase();
		labelCount[label] = (labelCount[label] || 0) + 1;
	});

	// ROW RENDERING
	filteredRows.forEach((r) =>
	{
		const tr = document.createElement("tr");
		const normalizedLabel = (r[0] || "").toLowerCase();

		if (labelCount[normalizedLabel] > 1)
		{
			tr.classList.add("duplicate");
		}

		r.slice(0, fieldCount).forEach((cell, j) =>
		{
			const td = document.createElement("td");

			td.textContent = cell || "—";

			if (columnWidths && columnWidths[j])
			{
				td.style.width = `${columnWidths[j] + columnSpacer}px`;
				td.style.minWidth = `${columnWidths[j] + columnSpacer}px`;
				td.style.maxWidth = `${columnWidths[j] + columnSpacer}px`;
			}

			tr.appendChild(td);
		});

		table.appendChild(tr);
	});

	// SUMMARY
	const summaryTable = document.createElement("table");
	const summaryRow = document.createElement("tr");
	const summaryCell = document.createElement("td");

	summaryCell.textContent = `Showing ${filteredRows.length} of ${rows.length} items`;

	summaryCell.style.fontWeight = "bold";
	summaryCell.style.padding = "10px";

	summaryRow.appendChild(summaryCell);
	summaryTable.appendChild(summaryRow);

	// OUTPUT
	const out = document.getElementById("output");
	out.innerHTML = "";

	out.appendChild(summaryTable);
	out.appendChild(table);
}

function formatHeader(str)
{
	return (str || "").trim();
}

function getTotalItemCount()
{
    return rows.length;
}

function getTotalItemsOfType(analyticName)
{
	return rows.filter(r => r[0] === `${analyticName}`).length;
}

//#region fetch data

async function fetchData(columnSizes)
{
    await pullFromGoogleSheet();

    const res = await fetch("../data.csv");
    const text = await res.text();

    const lines = text.split(/\r?\n/).filter(line => line.trim());
    headers = lines[0].split(",").map(h => formatHeader(h));
    rows = lines.slice(1).map(l => l.split(",").map(c => c.trim()));

    displayCSV(columnSizes);
    displayHomeStats();
}

function fetchFilteredData(filter, fieldCount, replacedHeaders, columnSizes)
{
	fetch("../data.csv")
		.then(res => res.text())
		.then(text => 
		{
			const lines = text.split(/\r?\n/).filter(line => line.trim());
			headers = lines[0].split(",").map(h => formatHeader(h));
			rows = lines.slice(1).map(l => l.split(",").map(c => c.trim()));

			displayFilteredCSV(filter, fieldCount, replacedHeaders, columnSizes);
			displayHomeStats(); 
			displayStats_GameSessionStart(); 
		});
}

//#endregion fetch data

//#region display stats

function displayHomeStats()
{
	const str = ``
	+ `<h3>Count of each analytic</h3>`
	+ `<b>Total item count:</b> ${getTotalItemCount()}<br>`
	+ `<b><a href="../analytic_pages/GameSessionStart.html">GameSessionStart:</a></b> ${getTotalItemsOfType('GameSessionStart')}<br>`
	+ `<b><a href="../analytic_pages/GameSessionEnd.html">GameSessionEnd:</a></b> ${getTotalItemsOfType('GameSessionEnd')}<br>`
	+ `<b><a href="../analytic_pages/MPSessionHosted.html">MPSessionHosted:</a></b> ${getTotalItemsOfType('MPSessionHosted')}<br>`
	+ `<b><a href="../analytic_pages/MPSessionClosed.html">MPSessionClosed:</a></b> ${getTotalItemsOfType('MPSessionClosed')}<br>`
	+ `<b><a href="../analytic_pages/MPSessionJoined.html">MPSessionJoined:</a></b> ${getTotalItemsOfType('MPSessionJoined')}<br>`
	+ `<b><a href="../analytic_pages/MPSessionLeft.html">MPSessionLeft:</a></b> ${getTotalItemsOfType('MPSessionLeft')}<br>`
	+ `<b><a href="../analytic_pages/LevelStarted.html">LevelStarted:</a></b> ${getTotalItemsOfType('LevelStarted')}<br>`
	+ `<b><a href="../analytic_pages/LevelDone.html">LevelDone:</a></b> ${getTotalItemsOfType('LevelDone')}<br>`
	+ `<b><a href="../analytic_pages/PlayerDeath.html">PlayerDeath:</a></b> ${getTotalItemsOfType('PlayerDeath')}<br>`
	+ `<b><a href="../analytic_pages/RoomEntered.html">RoomEntered:</a></b> ${getTotalItemsOfType('RoomEntered')}<br>`
	+ `<b><a href="../analytic_pages/RoomDefeated.html">RoomDefeated:</a></b> ${getTotalItemsOfType('RoomDefeated')}<br>`
	+ `<b><a href="../analytic_pages/CharacterChangedDuringSession.html">CharacterChangedDuringSession:</a></b> ${getTotalItemsOfType('CharacterChangedDuringSession')}<br>`; 

	document.getElementById("statsPanel").innerHTML =  str; 
}

function displayStats_GameSessionStart()
{
	const str = `<h3>GameSessionStart</h3>`
	+ `<b>UUIDs:</b> ${''}<br>`
	+ `<b>Platforms:</b> ${''}`
	;

	document.getElementById("statsPanel_analytic").innerHTML =  str; 
}

//#endregion display stats

function initializeAnalyticsPage(config)
{
	const filterBar = document.getElementById("filterBar");

	filterBar.innerHTML = "";

	const baseHeaders =
	[
		"analyticName",
		"realTimeStamp",
		"uuid",
		"discordUser",
		"platform"
	];

	const allHeaders =
	[
		...baseHeaders,
		...config.headers
	];

	allHeaders.forEach((header, i) =>
	{
		const input = document.createElement("input");

		// IDs
		if (i === 0) input.id = "analyticFilter";
		else if (i === 1) input.id = "timestampFilter";
		else if (i === 2) input.id = "uuidFilter";
		else if (i === 3) input.id = "usernameFilter";
		else if (i === 4) input.id = "platformFilter";
		else input.id = `extraFilter${i - 5}`;

		// Placeholder
		input.placeholder = header;

		// Width
		// input.style.height = "40px";
		input.style.width = `${config.columnWidths[i] + columnSpacer}px`;

		// Analytic field behavior
		if (i === 0)
		{
			input.value = config.filter;
			input.readOnly = true;
			input.disabled = true;
		}

		// Re-render
		input.oninput = () =>
		{
			displayFilteredCSV(
				config.filter,
				config.fieldCount,
				config.headers,
				config.columnWidths
			);
		};

		filterBar.appendChild(input);
	});

	// Initial render
	fetchFilteredData(
		config.filter,
		config.fieldCount,
		config.headers,
		config.columnWidths
	);
}

//#region maths

function getTotal(arr) 
{
    return arr.reduce((total, current) => total + current, 0);
}

function getAverage(arr) 
{
    if (arr.length === 0) 
	{
        return 0;
    }

    const total = arr.reduce((sum, current) => sum + current, 0);

    return total / arr.length;
}

function getMedian(arr) 
{
    if (arr.length === 0) 
	{
        return 0;
    }

    const sorted = [...arr].sort((a, b) => a - b);

    const middle = Math.floor(sorted.length / 2);

    if (sorted.length % 2 === 0) 
	{
        return (sorted[middle - 1] + sorted[middle]) / 2;
    }

    return sorted[middle];
}

function getMode(arr) 
{
    if (arr.length === 0) 
	{
        return null;
    }

    const counts = {};
    let mode = arr[0];
    let maxCount = 0;

    for (const num of arr) 
	{
        counts[num] = (counts[num] || 0) + 1;

        if (counts[num] > maxCount) 
		{
            maxCount = counts[num];
            mode = num;
        }
    }

    return mode;
}

function getMin(arr) 
{
    if (arr.length === 0) 
	{
        return null;
    }

    let min = arr[0];

    for (const num of arr) 
	{
        if (num < min) 
		{
            min = num;
        }
    }

    return min;
}

function getMax(arr) 
{
    if (arr.length === 0) 
	{
        return null;
    }

    let max = arr[0];

    for (const num of arr) 
	{
        if (num > max) 
		{
            max = num;
        }
    }

    return max;
}

function getStandardDeviation(arr) 
{
    const variance = getVariance(arr);
    if (variance === null) 
	{
		return null;
	}

    return Math.sqrt(variance);
}

function getRange(arr) 
{
    if (arr.length === 0) 
	{
		return null;
	}

    let min = arr[0];
    let max = arr[0];

    for (const num of arr) 
	{
        if (num < min) min = num;
        if (num > max) max = num;
    }

    return max - min;
}

function getVariance(arr) 
{
    if (arr.length === 0) return null;

    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;

    const squaredDiffs = arr.map(num => (num - mean) ** 2);

    return squaredDiffs.reduce((a, b) => a + b, 0) / arr.length;
}

//#endregion


function initializeGraph()
{
    const ctx = document.getElementById("graphCanvas");

    chart = new Chart(ctx, {
    type: "scatter",
    data: {
        datasets: [
			{
                label: "origin",
                data: originPoints,
                backgroundColor: "black",
                borderColor: "black",
                pointRadius: 0.5
            },
            {
                label: "sessionPoints",
                data: sessionPoints,
                backgroundColor: "blue",
                borderColor: "blue",
                pointRadius: 1
            }
        ]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            x: {
                type: "linear",
                position: "bottom"
            }
        }
    }
});
}

function addPoints()
{
    const xValues = document.getElementById("xInput").value
        .split(",")
        .map(v => parseFloat(v.trim()))
        .filter(v => !isNaN(v));

    const yValues = document.getElementById("yInput").value
        .split(",")
        .map(v => parseFloat(v.trim()))
        .filter(v => !isNaN(v));

    const pairCount = Math.min(xValues.length, yValues.length);

    if (pairCount === 0) return;

    for (let i = 0; i < pairCount; i++)
    {
        graphData.push({
            x: xValues[i],
            y: yValues[i]
        });
    }

    if (chart) chart.update();
}

function plotFromColumns(analyticName)
{
	const xSize = parseInt(document.getElementById("xSize").value);
    const ySize = parseInt(document.getElementById("ySize").value);

    const xCol = parseInt(document.getElementById("xCol").value);
    const yCol = parseInt(document.getElementById("yCol").value);

	console.log(`Plotting points from columns ${xCol} and ${yCol}`); 

    if (isNaN(xCol) || isNaN(yCol)) return;

    const points = [];

    for (const r of rows)
    {
        // filter ONLY PlayerDeath rows
        if ((r[0] || "").toLowerCase() !== analyticName.toLowerCase()) continue;

        const xRaw = r[xCol];
        const yRaw = r[yCol];

		const x = normalizeValue(xRaw);
		const y = normalizeValue(yRaw);

        if (isNaN(x) || isNaN(y)) continue;

        points.push({ x, y });
    }

	// Clear old charts
	console.log(`Clearing old sessions`); 
    sessionPoints.length = 0;
	originPoints.length = 0;

	// Put origin in Test dataset
	originPoints.push({
		x: 0,
		y: 0
	});

	originPoints.push({
		x: xSize,
		y: ySize
	});

	// Put real points in Session dataset
	sessionPoints.push(...points);

	console.log(`New points in sessions: ${originPoints.length} and ${sessionPoints.length}`); 

	if (chart) chart.update();
}

function normalizeValue(v)
{
    if (v === true || v === "true" || v === "TRUE") return 0;
    if (v === false || v === "false" || v === "FALSE") return 1;

    if (v === "Windows") return 0;
    if (v === "Mac") return 1;
    if (v === "Linux") return 2;

    if (v === "Hex") return 0;
    if (v === "Kamaria") return 1;

    const n = parseFloat(v);
    return isNaN(n) ? null : n;
}