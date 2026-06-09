import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const exportService = {
    exportToPDF: async (data, orientation = 'p') => {
        try {
            // Di dalam file: exportService.js

            const wordify = (inputdata) => {
                if (!inputdata) {
                    return '';
                }

                // ✨ FIX: Menggunakan Regex untuk penanganan yang lebih baik
                // 1. Menghapus tanda hubung
                // 2. Menambahkan spasi di antara huruf kecil dan huruf besar (misal, "camelCase" -> "camel Case")
                let result = inputdata
                    .split('-').join('')
                    .replace(/([a-z])([A-Z])/g, '$1 $2');

                return result;
            };

            const doc = new jsPDF(orientation, 'mm', 'a4');

            // Set font
            doc.setFont('helvetica', 'normal');

            // Add title
            doc.setFontSize(16);
            doc.text(wordify(data.filename), 15, 15);

            // Prepare table data
            const headers = data.header.map((col) => col.header);
            const rows = data.rows.map((row) =>
                data.header.map((col) => {
                    const value = row[col.key];
                    return value !== null && value !== undefined ? value.toString() : '';
                })
            );

            // Get page width (excluding margins)
            const pageWidth = doc.internal.pageSize.getWidth();
            const contentWidth = pageWidth - 30; // 15mm margin on each side

            // Calculate proportional column widths based on available space
            const totalContentLength = headers.reduce((total, header, index) => {
                const maxLength = Math.max(header.length, ...rows.map((row) => (row[index] || '').toString().length));
                return total + maxLength;
            }, 0);

            const columnWidths = {};
            headers.forEach((header, index) => {
                const maxLength = Math.max(header.length, ...rows.map((row) => (row[index] || '').toString().length));
                // Calculate proportional width based on content length
                const proportion = maxLength / totalContentLength;
                columnWidths[index] = proportion * contentWidth;
            });

            // Add table
            autoTable(doc, {
                head: [headers],
                body: rows,
                startY: 25,
                theme: 'grid',
                styles: {
                    fontSize: 8,
                    cellPadding: 2,
                    overflow: 'linebreak',
                    halign: 'left'
                },
                headStyles: {
                    fillColor: [242, 111, 27], // #F26F1B
                    textColor: [255, 255, 255],
                    fontSize: 9,
                    fontStyle: 'bold',
                    halign: 'center'
                },
                columnStyles: Object.keys(columnWidths).reduce((acc, index) => {
                    acc[index] = {
                        cellWidth: columnWidths[index]
                    };
                    return acc;
                }, {}),
                alternateRowStyles: {
                    fillColor: [245, 245, 245]
                },
                margin: { top: 25, right: 15, bottom: 15, left: 15 },
                didDrawPage: function (data) {
                    // Get total pages after content is added
                    const totalPagesExp = doc.internal.getNumberOfPages();

                    // For each page, print the page number and the total pages
                    for(let i = 1; i <= totalPagesExp; i++) {
                        doc.setPage(i);
                        const pageSize = doc.internal.pageSize;
                        const pageHeight = pageSize.height ? pageSize.height : pageSize.getHeight();
                        const pageWidth = pageSize.width ? pageSize.width : pageSize.getWidth();

                        // Clear any existing content in footer area
                        doc.setFillColor(255, 255, 255);
                        doc.rect(0, pageHeight - 15, pageSize.width, 15, 'F');

                        // Set text properties
                        doc.setFontSize(8);
                        doc.setTextColor(0, 0, 0);

                        // Calculate page number text and its width
                        const pageText = `Page ${i} of ${totalPagesExp}`;
                        const pageTextWidth = doc.getStringUnitWidth(pageText) * doc.internal.getFontSize() / doc.internal.scaleFactor;

                        // Position page numbers with proper spacing from right margin
                        doc.text(pageText, pageWidth - pageTextWidth - 15, pageHeight - 10);

                        // Add date
                        const today = new Date();
                        const formattedDate = today.toLocaleDateString("en-GB", {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric'
                        });
                        doc.text(`Export Date: ${formattedDate}`, 15, pageHeight - 10);
                    }
                }
            });

            // Save PDF
            doc.save(`${data.filename}.pdf`);
        } catch (error) {
            console.error('Error exporting PDF:', error);
            throw error;
        }
    },


    exportToExcel: async (data) => {
        try {
            console.log('data', data);
            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Sheet1');

            // Set Header
            worksheet.columns = data.header.map((col) => ({
                ...col,
                width: null // Reset width for auto-sizing
            }));

            // Add rows
            data.rows.forEach((row) => {
                worksheet.addRow(row);
            });

            // Style header row
            const headerRow = worksheet.getRow(1);
            headerRow.font = { bold: true };
            headerRow.font = {
                bold: true,
                color: { argb: '000000' }
            };

            // Auto-fit columns
            worksheet.columns.forEach((column) => {
                let maxLength = 0;
                column.eachCell({ includeEmpty: true }, (cell) => {
                    const columnLength = cell.value ? cell.value.toString().length : 10;
                    if (columnLength > maxLength) {
                        maxLength = columnLength;
                    }
                });
                column.width = Math.min(maxLength + 2, 30); // Add padding and cap width
            });

            // Add borders to all cells
            worksheet.eachRow((row) => {
                row.eachCell((cell) => {
                    cell.border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                });
            });

            // Alternate row colors
            worksheet.eachRow((row, rowNumber) => {
                if (rowNumber > 1 && rowNumber % 2 === 0) {
                    row.eachCell((cell) => {
                        cell.fill = {
                            type: 'pattern',
                            pattern: 'solid',
                            fgColor: { argb: 'F5F5F5' }
                        };
                    });
                }
            });

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            saveAs(blob, `${data.filename}.xlsx`);
        } catch (error) {
            console.error('Error exporting Excel:', error);
            throw error;
        }
    }

};
