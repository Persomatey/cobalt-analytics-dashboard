let rows = [];
let headers = [];

let chart;
let graphData = [];
let sessionPoints = [];
let originPoints = [];

let dataFetched = false; 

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

	console.log(`Google Sheet pulled: ${postRes.ok}`);
	// console.log(`CSV data:\n${csvText}`);  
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

//#region fetch data

async function fetchData(columnSizes)
{
    await pullFromGoogleSheet();

    // const res = await fetch("../data.csv");
	const res = await fetch("/data");
    const text = await res.text();

	// console.log(`current data.csv:\n${text}`); 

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
			dataFetched = true; 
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

function displayStats_GameSessionStart(analyticName)
{
	let win = countOccurrencesInColumn(analyticName, 4, "Windows"); 
	let mac = countOccurrencesInColumn(analyticName, 4, "Mac"); 
	let lin = countOccurrencesInColumn(analyticName, 4, "Linux"); 
	let edi = countOccurrencesInColumn(analyticName, 4, "Editor"); 

	let arr = [win, mac, lin, edi]; 

	const str = `<h3>GameSessionStart</h3>`
	+ `<b>Unique UUIDs:</b> ${getUniqueCountByColumn(analyticName, 2)}`
	+ `<br><b>Platforms:</b>`
	+ `<br>Windows: ${win} <i>(${getPercentageInArray(arr, win)}%)</i>`
	+ `<br>Mac: ${mac} <i>(${getPercentageInArray(arr, mac)}%)</i>`
	+ `<br>Linux: ${lin} <i>(${getPercentageInArray(arr, lin)}%)</i>`
	+ `<br>Editor: ${edi} <i>(${getPercentageInArray(arr, edi)}%)</i>`
	+ `<br><b>First sessions:</b> ${countOccurrencesInColumn(analyticName, 5, "TRUE" || "True" || "true")}`
	+ `<br><b>Returning sessions:</b> ${countOccurrencesInColumn(analyticName, 5, "FALSE" || "False" || "false")}`
	+ `<br><b>Average per user:</b> ${getAverage(getValueFrequenciesByColumn(analyticName, 2))}`
	+ `<br><b>Median per user:</b> ${getMedian(getValueFrequenciesByColumn(analyticName, 2))}`
	+ `<br><b>Mode per user:</b> ${getMode(getValueFrequenciesByColumn(analyticName, 2))}`
	+ `<br><b>Max of all users:</b> ${getMax(getValueFrequenciesByColumn(analyticName, 2))}`
	+ `<br><b>Min of all users:</b> ${getMin(getValueFrequenciesByColumn(analyticName, 2))}`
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

function getTotalItemCount()
{
    return rows.length;
}

function getTotalItemsOfType(analyticName)
{
	return rows.filter(r => r[0] === `${analyticName}`).length;
}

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

function getUniqueCountByColumn(analyticName, columnIndex)
{
    const seen = new Set();

    for (const r of rows)
    {
        const col0 = (r[0] || "").toString();

        // filter by first column match
        if (col0 !== analyticName) 
		{
			continue;
		}

        const value = r[columnIndex];

        if (value === undefined || value === null || value === "") 
		{
			continue;
		}

        seen.add(value);
    }

    return seen.size;
}

function countOccurrencesInColumn(analyticName, columnIndex, targetValue)
{
    let count = 0;

    const match = (analyticName || "").toString().toLowerCase().trim();
    const target = (targetValue || "").toString().toLowerCase().trim();

    for (const r of rows)
    {
        const col0 = (r[0] || "").toString().toLowerCase().trim();

        // filter by first column
        if (col0 !== match) continue;

        const value = (r[columnIndex] || "").toString().toLowerCase().trim();

        if (value === target)
        {
            count++;
        }
    }

    return count;
}

function getPercentageInArray(arr, target)
{
	let total = 0; 

	for(var i = 0; i < arr.length; i++)
	{
		total += arr[i]; 
	}

	let fl = target / total; 

	return (fl * 100).toFixed(2); 
	// return fl; 
}

function getValueFrequenciesByColumn(analyticName, columnIndex)
{
    const counts = {};

    const target = (analyticName || "").toString().toLowerCase().trim();

    for (const r of rows)
    {
        const col0 = (r[0] || "").toString().toLowerCase().trim();

        // filter by analytic
        if (col0 !== target) continue;

        const value = (r[columnIndex] || "").toString().trim();

        if (!value) continue;

        counts[value] = (counts[value] || 0) + 1;
    }

    // return just the counts as an array (like you requested)
    return Object.values(counts);
}

//#endregion

//#region graph stuff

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

//#endregion graph stuff

//#region subheader
function copyText(text)
{
    navigator.clipboard.writeText(text)
        .then(() =>
        {
            console.log(`Copied: ${text}`);
			document.getElementById("copyRes").innerHTML = "<- copied!";
        })
        .catch(err =>
        {
            console.error("Failed to copy text:", err);
			document.getElementById("copyRes").innerHTML = "<- failed to copy";
        });
}
//#endregion subheader