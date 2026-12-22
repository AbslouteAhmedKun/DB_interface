/* Slide SQL lab: Customers, aggregates and window functions. */
(function (App) {
  'use strict';

  const { $, $$, escapeHTML, tableHTML, codeBlock, rowCount, DATA } = App;

  function initSlideSql() {
    const box = $('#slide-sql');
    if (!box) return;
    const baseCustomers = [
      { CustomerID: 1, CustomerName: 'Alfreds Futterkiste', City: 'Berlin', Country: 'Germany' },
      { CustomerID: 2, CustomerName: 'Ana Trujillo', City: 'México DATA.F.', Country: 'Mexico' },
      { CustomerID: 3, CustomerName: 'Antonio Moreno', City: 'México DATA.F.', Country: 'Mexico' },
      { CustomerID: 4, CustomerName: 'Around the Horn', City: 'London', Country: 'UK' },
      { CustomerID: 5, CustomerName: 'Berglunds snabbköp', City: 'Luleå', Country: 'Sweden' }
    ];
    const CUST_COLS = ['CustomerID', 'CustomerName', 'City', 'Country'];
    const clone = (rows) => rows.map((r) => Object.assign({}, r));
    let customers = clone(baseCustomers);
    let mutated = false;
    const products = [
      { ProductID: 'P10', ProductName: 'Laptop', Price: 18000 },
      { ProductID: 'P22', ProductName: 'Mouse', Price: 150 },
      { ProductID: 'P31', ProductName: 'Keyboard', Price: 450 },
      { ProductID: 'P45', ProductName: 'Monitor', Price: 3200 }
    ];
    const employees = [
      { EmployeeID: 1, Name: 'Ali', Department: 'CS', Salary: 9000 },
      { EmployeeID: 2, Name: 'Mona', Department: 'CS', Salary: 12000 },
      { EmployeeID: 3, Name: 'Omar', Department: 'IS', Salary: 8000 },
      { EmployeeID: 4, Name: 'Sara', Department: 'IS', Salary: 7000 },
      { EmployeeID: 5, Name: 'Nour', Department: 'CS', Salary: 9000 }
    ];
    const ranked = employees.map((e) => Object.assign({}, e, {
      Rank_In_Dept: 1 + employees.filter((x) => x.Department === e.Department && x.Salary > e.Salary).length
    })).sort((a, b) => a.Department.localeCompare(b.Department) || a.Rank_In_Dept - b.Rank_In_Dept || a.EmployeeID - b.EmployeeID);

    const ops = [
      {
        title: 'SELECT *', kind: 'DQL',
        desc: 'SELECT * returns every column for every row.',
        sql: 'SELECT * FROM Customers;',
        cols: CUST_COLS, rows: () => customers
      },
      {
        title: 'SELECT columns', kind: 'DQL',
        desc: 'Naming columns explicitly returns only what you need — faster and clearer to read. SQL keywords are not case sensitive.',
        sql: 'SELECT CustomerName, City\nFROM Customers;',
        cols: ['CustomerName', 'City'], rows: () => customers
      },
      {
        title: 'WHERE', kind: 'DQL',
        desc: 'WHERE keeps only rows that satisfy the condition. Text values are quoted; numeric comparisons are not. WHERE also works inside UPDATE and DELETE.',
        sql: "SELECT *\nFROM Customers\nWHERE Country = 'Mexico';",
        cols: CUST_COLS, rows: () => customers.filter((c) => c.Country === 'Mexico')
      },
      {
        title: 'ORDER BY', kind: 'DQL',
        desc: 'ORDER BY sorts ascending (ASC) by default; DESC reverses the order. Listing a second column breaks ties.',
        sql: 'SELECT *\nFROM Customers\nORDER BY Country ASC, CustomerName ASC;',
        cols: CUST_COLS,
        rows: () => customers.slice().sort((a, b) => a.Country.localeCompare(b.Country) || a.CustomerName.localeCompare(b.CustomerName))
      },
      {
        title: 'INSERT', kind: 'DML',
        desc: 'Name the columns explicitly: this is safer and does not break when the table structure changes. The row is added to the simulated table below.',
        sql: "INSERT INTO Customers (CustomerName, City, Country)\nVALUES ('Cardinal', 'Stavanger', 'Norway');",
        cols: CUST_COLS,
        mutate: () => {
          mutated = true;
          if (customers.some((c) => c.CustomerName === 'Cardinal')) return 'Cardinal is already in the simulated table.';
          customers.push({ CustomerID: 6, CustomerName: 'Cardinal', City: 'Stavanger', Country: 'Norway', _new: true });
          return '1 row inserted: Cardinal (CustomerID 6).';
        },
        rows: () => customers
      },
      {
        title: 'UPDATE', kind: 'DML',
        desc: 'The WHERE clause decides which rows change. Without WHERE, every row in the table is modified — always check WHERE before running an UPDATE.',
        sql: "UPDATE Customers\nSET City = 'Frankfurt'\nWHERE CustomerID = 1;",
        cols: CUST_COLS,
        mutate: () => {
          mutated = true;
          const c = customers.find((x) => x.CustomerID === 1);
          if (!c) return 'CustomerID 1 was deleted. Press Reset Customers to restore the table.';
          if (c.City === 'Frankfurt') return 'CustomerID 1 is already updated.';
          c.City = 'Frankfurt'; c._changed = true;
          return "1 row updated: CustomerID 1 city is now 'Frankfurt'. (The slide also sets ContactName; this sample Customers table has no ContactName column.)";
        },
        rows: () => customers
      },
      {
        title: 'DELETE', kind: 'DML',
        desc: 'DELETE removes rows. The table itself, its columns and its indexes stay. Without WHERE it deletes every row.',
        sql: "DELETE FROM Customers\nWHERE CustomerName = 'Alfreds Futterkiste';",
        cols: CUST_COLS,
        mutate: () => {
          mutated = true;
          const before = customers.length;
          customers = customers.filter((c) => c.CustomerName !== 'Alfreds Futterkiste');
          return before === customers.length ? 'Alfreds Futterkiste is already deleted. Press Reset Customers to restore the table.' : '1 row deleted. The table structure remains intact.';
        },
        rows: () => customers
      },
      {
        title: 'MIN() / MAX()', kind: 'DQL',
        desc: 'MIN returns the smallest value in a column; MAX returns the largest. Both ignore NULL values.',
        sql: 'SELECT MIN(Price) AS SmallestPrice FROM Products;\nSELECT MAX(Price) AS LargestPrice FROM Products;',
        cols: ['SmallestPrice', 'LargestPrice'],
        rows: () => [{ SmallestPrice: Math.min(...products.map((p) => p.Price)), LargestPrice: Math.max(...products.map((p) => p.Price)) }],
        note: 'Products sample: Laptop 18000, Mouse 150, Keyboard 450, Monitor 3200.'
      },
      {
        title: 'COUNT / AVG / SUM', kind: 'DQL',
        desc: 'COUNT counts matching rows; AVG returns the mean of a numeric column; SUM totals a numeric column. All three ignore NULL values.',
        sql: 'SELECT COUNT(ProductID) FROM Products;\nSELECT AVG(Price) FROM Products;\nSELECT SUM(Quantity) FROM OrderDetails;',
        cols: ['ProductCount', 'AvgPrice', 'TotalQuantity'],
        rows: () => [{
          ProductCount: products.length,
          AvgPrice: products.reduce((s, p) => s + p.Price, 0) / products.length,
          TotalQuantity: [2, 1, 5, 3].reduce((s, q) => s + q, 0)
        }],
        note: 'Products has 4 rows with prices 18000, 150, 450 and 3200, so AVG = 5450. OrderDetails sample quantities are 2, 1, 5 and 3, so SUM = 11.'
      },
      {
        title: 'Window RANK()', kind: 'DQL',
        desc: 'A window function calculates across related rows without collapsing them: each employee keeps their own row and gets a rank inside their department. RANK() gives tied values the same rank.',
        sql: 'SELECT EmployeeID, Name, Department, Salary,\n       RANK() OVER (\n         PARTITION BY Department\n         ORDER BY Salary DESC\n       ) AS Rank_In_Dept\nFROM Employees;',
        cols: ['EmployeeID', 'Name', 'Department', 'Salary', 'Rank_In_Dept'],
        rows: () => ranked,
        note: 'Sample Employees: CS has Mona (12000), Ali and Nour (both 9000); IS has Omar (8000) and Sara (7000). Ali and Nour tie at rank 2. Other window functions: ROW_NUMBER, DENSE_RANK, LEAD, LAG.'
      }
    ];

    let active = 0;
    let note = '';
    function render() {
      const op = ops[active];
      const rows = op.rows();
      const showReset = mutated && (op.kind === 'DML' || op.mutate);
      box.innerHTML = `
        <div class="op-tabs">${ops.map((o, i) => `<button class="op-btn${i === active ? ' active' : ''}" type="button" data-ss="${i}" aria-pressed="${i === active}">${escapeHTML(o.title)}</button>`).join('')}</div>
        <div class="ss-bar"><span class="ss-tag">${escapeHTML(op.kind)}</span><span class="ss-desc">${escapeHTML(op.desc)}</span></div>
        ${codeBlock('SQL from the slides', op.sql)}
        <div class="ss-result-head"><h4>Result</h4><span>${rowCount(rows.length)}</span></div>
        ${tableHTML(op.cols, rows, { rowClass: (r) => (r._new || r._changed ? 'row-new' : '') })}
        ${note ? `<p class="ss-note">${escapeHTML(note)}</p>` : ''}
        ${op.note ? `<p class="ss-note">${escapeHTML(op.note)}</p>` : ''}
        ${showReset ? '<button class="btn btn-small btn-plain" type="button" id="ss-reset">Reset Customers to the slide rows</button>' : ''}`;
      $$('[data-ss]', box).forEach((btn) => btn.addEventListener('click', () => {
        active = Number(btn.dataset.ss);
        const chosen = ops[active];
        note = chosen.mutate ? chosen.mutate() : '';
        render();
      }));
      const resetBtn = $('#ss-reset', box);
      if (resetBtn) resetBtn.addEventListener('click', () => {
        customers = clone(baseCustomers); mutated = false; note = 'Customers restored to the 5 slide sample rows.'; render();
      });
    }
    render();
  }

  App.registerWidget('slide sql', initSlideSql);
})(window.DBGuide);
