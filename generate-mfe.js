#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');

// =================================================================
// Fungsi Utilitas (Mirip dengan fungsi di bash script)
// =================================================================

const colors = {
    RED: "\x1b[31m",
    GREEN: "\x1b[32m",
    YELLOW: "\x1b[33m",
    BLUE: "\x1b[34m",
    MAGENTA: "\x1b[35m",
    CYAN: "\x1b[36m",
    RESET: "\x1b[0m"
};

const printColor = (color, text) => {
    console.log(`${color}${text}${colors.RESET}`);
};

const printHeader = () => {
    console.clear();
    printColor(colors.CYAN, "╔══════════════════════════════════════════════════════════════╗");
    printColor(colors.CYAN, "║                                                              ║");
    printColor(colors.CYAN, "║              MICRO FRONTEND GENERATOR (JS Version)           ║");
    printColor(colors.CYAN, "║                                                              ║");
    printColor(colors.CYAN, "╚══════════════════════════════════════════════════════════════╝");
    console.log("");
};

const printStep = (text) => printColor(colors.YELLOW, `⏩ ${text}`);
const printSuccess = (text) => printColor(colors.GREEN, `✅ ${text}`);
const printError = (text) => printColor(colors.RED, `❌ ${text}`);
const printInfo = (text) => printColor(colors.BLUE, `ℹ️  ${text}`);
const printInput = (text) => process.stdout.write(`${colors.MAGENTA}${text}${colors.RESET}`);

// Fungsi untuk membuat pertanyaan ke user secara asynchronous
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const askQuestion = (query) => {
    return new Promise(resolve => rl.question(query, resolve));
};


// =================================================================
// Fungsi Utama Generator
// =================================================================

async function main() {
    printHeader();
    printInfo("Generator ini akan membuat modul MFE baru berdasarkan template 'mfe-sample'.");
    console.log("");

    // 1. Meminta input dari pengguna
    let new_mfe_name = '';
    while (!new_mfe_name) {
        new_mfe_name = await askQuestion(`${colors.MAGENTA}Masukkan nama untuk modul MFE baru (contoh: mfe-my-module): ${colors.RESET}`);
        if (!new_mfe_name) {
            printError("Nama modul tidak boleh kosong!");
        }
    }

    let new_mfe_port = await askQuestion(`${colors.MAGENTA}Masukkan port untuk modul MFE baru (default: 3001): ${colors.RESET}`);
    if (!new_mfe_port) {
        new_mfe_port = "3001";
        printInfo(`Menggunakan port default: ${new_mfe_port}`);
    }

    // 2. Definisi variabel dan path
    const current_mfe_name = "mfe-sample";
    const current_mfe_port = "3071";

    const base_dir = path.join(__dirname, '..');
    const current_project_path = path.join(base_dir, current_mfe_name);
    const new_project_path = path.join(base_dir, new_mfe_name);

    // Transformasi nama (sama seperti `sed`)
    const transformed_name = new_mfe_name.replace(/^mfe-/, '').replace(/-/g, '');
    const new_route_path = `app/${new_mfe_name.replace(/^mfe-/, '')}`;
    const current_webpack_name = "sample";

    console.log("");
    printInfo("Detail konfigurasi:");
    printInfo(`• Nama modul baru        : ${new_mfe_name}`);
    printInfo(`• Port                   : ${new_mfe_port}`);
    printInfo(`• Direktori tujuan       : ${new_project_path}`);
    printInfo(`• Path Rute Aplikasi     : ${new_route_path}`);
    console.log("");

    // 3. Validasi dan konfirmasi
    if (!fs.existsSync(current_project_path)) {
        printError(`Direktori sumber '${current_project_path}' tidak ditemukan.`);
        process.exit(1);
    }

    if (fs.existsSync(new_project_path)) {
        printError(`Direktori tujuan '${new_project_path}' sudah ada.`);
        process.exit(1);
    }

    const confirmation = await askQuestion(`${colors.MAGENTA}Apakah Anda ingin melanjutkan? (y/n): ${colors.RESET}`);
    if (confirmation.toLowerCase() !== 'y') {
        printInfo("Proses dibatalkan oleh pengguna.");
        process.exit(0);
    }

    console.log("");
    printStep("Membuat modul MFE baru...");

    // 4. Menyalin file
    printStep("Menyalin file-file dari template...");
    try {
        fs.cpSync(current_project_path, new_project_path, {
            recursive: true,
            // Filter untuk mengecualikan node_modules dan .git
            filter: (source) => {
                const baseName = path.basename(source);
                return baseName !== 'node_modules' && baseName !== '.git';
            }
        });
        printSuccess("File berhasil disalin.");
    } catch (error) {
        printError(`Gagal menyalin file: ${error.message}`);
        process.exit(1);
    }

    // Pindah ke direktori baru
    process.chdir(new_project_path);
    printInfo(`Berpindah ke direktori: ${process.cwd()}`);

    // 5. Memperbarui file-file konfigurasi

    // Update package.json
    printStep("Memperbarui package.json...");
    try {
        const packageJsonPath = path.join(new_project_path, 'package.json');
        let content = fs.readFileSync(packageJsonPath, 'utf8');
        content = content.replace(`"name": "${current_mfe_name}"`, `"name": "${new_mfe_name}"`);
        content = content.replace(`PORT=${current_mfe_port}`, `PORT=${new_mfe_port}`);
        fs.writeFileSync(packageJsonPath, content, 'utf8');
        printSuccess("package.json telah diperbarui.");
    } catch (error) {
        printError(`Gagal memperbarui package.json: ${error.message}`);
    }

    // Update webpack.config.js
    printStep("Memperbarui webpack.config.js...");
    try {
        const webpackConfigPath = path.join(new_project_path, 'webpack.config.js');
        let content = fs.readFileSync(webpackConfigPath, 'utf8');
        content = content.replace(`mfeScopeName = '${current_webpack_name}'`, `mfeScopeName = '${transformed_name}'`);
        content = content.replace(`port: ${current_mfe_port}`, `port: ${new_mfe_port}`);
        content = content.replace(`'./${current_webpack_name}'`, `'./${transformed_name}'`);
        fs.writeFileSync(webpackConfigPath, content, 'utf8');
        printSuccess("webpack.config.js telah diperbarui.");
    } catch (error) {
        printError(`Gagal memperbarui webpack.config.js: ${error.message}`);
    }

    // Fungsi untuk update file .env
    const updateEnvFile = (fileName) => {
        const filePath = path.join(new_project_path, fileName);
        if (fs.existsSync(filePath)) {
            let content = fs.readFileSync(filePath, 'utf8');
            // Ganti PUBLIC_PATH
            content = content.replace(
                new RegExp(`REACT_APP_PUBLIC_PATH=/mfe/${current_webpack_name}/`, 'g'),
                `REACT_APP_PUBLIC_PATH=/mfe/${transformed_name}/`
            );
            // Ganti ROUTE_PATH (mencari baris dan mengganti seluruhnya)
            content = content.replace(
                new RegExp(`^REACT_APP_ROUTE_PATH=.*`, 'm'),
                `REACT_APP_ROUTE_PATH=${new_route_path}`
            );
            fs.writeFileSync(filePath, content, 'utf8');
            printSuccess(`File ${fileName} telah diperbarui.`);
        } else {
            printInfo(`File ${fileName} tidak ditemukan, melewati...`);
        }
    };

    printStep("Memperbarui file konfigurasi .env...");
    updateEnvFile(".env");
    updateEnvFile(".env.dockerlocal");
    updateEnvFile(".env.docker");

    // Update README.md
    printStep("Memperbarui README.md...");
    try {
        const readmePath = path.join(new_project_path, 'README.md');

        // Buat konten README dinamis yang baru
        const readmeContent = `# ${new_mfe_name}

Modul Micro Frontend ini di-generate dari template \`mfe-sample\`.

## 🚀 Detail Konfigurasi

- **Nama Modul:** \`${new_mfe_name}\`
- **Port Pengembangan:** \`${new_mfe_port}\`
- **Path Rute Aplikasi:** \`${new_route_path}\`
- **Nama Webpack:** \`${transformed_name}\`

## 🛠️ Cara Menjalankan

1. Masuk ke direktori proyek dan instal dependensi:
   \`\`\`bash
   npm install
   # atau
   yarn install
   \`\`\`
2. Jalankan server development:
   \`\`\`bash
   npm start
   \`\`\`
   Aplikasi Anda akan berjalan di \`http://localhost:${new_mfe_port}\`

## ⚙️ Nginx Konfigurasi

Untuk menghubungkan MFE ini ke Host/Revo App, tambahkan blok konfigurasi berikut pada file \`nginx.conf\` Anda:

\`\`\`nginx
location /mfe/${transformed_name}/ {
    proxy_pass http://localhost:${new_mfe_port};
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # CORS headers
    add_header 'Access-Control-Allow-Origin' '*';
    add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS';
    add_header 'Access-Control-Allow-Headers' 'Origin, Content-Type, Accept';
}
\`\`\`
`;

        // Timpa file README lama dengan konten baru
        fs.writeFileSync(readmePath, readmeContent, 'utf8');
        printSuccess("README.md telah diperbarui.");
    } catch (error) {
        printError(`Gagal memperbarui README.md: ${error.message}`);
    }

    // 6. Tampilkan pesan sukses dan langkah selanjutnya
    console.log("");
    printSuccess(`Pembuatan modul MFE '${new_mfe_name}' dengan port '${new_mfe_port}' selesai.`);
    console.log("");
    printInfo("✨ Ringkasan Perubahan ✨");
    printInfo(`• Modul MFE baru '${new_mfe_name}' berhasil dibuat`);
    printInfo(`• Direktori: ${new_project_path}`);
    printInfo(`• Port: ${new_mfe_port}`);
    printInfo(`• Path Rute Aplikasi di .env: ${new_route_path}`);
    printInfo(`• File README.md telah disesuaikan`);
    console.log("");
    printStep("Langkah berikutnya:");
    printInfo(`1. Masuk ke direktori proyek: cd ${new_mfe_name}`);
    printInfo("2. Instal dependensi: npm install atau yarn install");
    printInfo("3. Jalankan aplikasi: npm start");
    console.log("");

    // Tampilkan contoh Nginx
    printStep("Contoh konfigurasi Nginx:");
    console.log("");
    printColor(colors.CYAN, `# --------------------------------------------------`);
    printColor(colors.CYAN, `# Konfigurasi Nginx untuk ${new_mfe_name}`);
    printColor(colors.CYAN, `# Tambahkan ke file nginx.conf Anda`);
    printColor(colors.CYAN, `# --------------------------------------------------`);
    console.log(`
location /mfe/${transformed_name}/ {
    proxy_pass http://localhost:${new_mfe_port};  # Port untuk ${new_mfe_name}
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # CORS headers
    add_header 'Access-Control-Allow-Origin' '*';
    add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS';
    add_header 'Access-Control-Allow-Headers' 'Origin, Content-Type, Accept';
}
`);

    printColor(colors.CYAN, "Selamat dahhh! 🚀");

    rl.close();
}

// Menjalankan fungsi utama dan menangani error
main().catch(err => {
    printError(`Terjadi error yang tidak terduga: ${err.message}`);
    rl.close();
});