#!/usr/bin/env node

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { CallToolRequestSchema, ListToolsRequestSchema } = require('@modelcontextprotocol/sdk/types.js');
const sharp = require('sharp');
const XLSX = require('xlsx');
const archiver = require('archiver');
const unzipper = require('unzipper');
const fs = require('fs-extra');
const path = require('path');
const mime = require('mime-types');

// 创建MCP服务器
const server = new Server(
  {
    name: "feedback-file-processing-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// 图片处理函数
async function processImage(inputPath, outputPath, options = {}) {
  try {
    let processor = sharp(inputPath);
    
    // 调整大小
    if (options.width || options.height) {
      processor = processor.resize(options.width, options.height, {
        fit: options.fit || 'inside',
        withoutEnlargement: true
      });
    }
    
    // 质量压缩
    if (options.quality) {
      const format = path.extname(outputPath).toLowerCase();
      if (format === '.jpg' || format === '.jpeg') {
        processor = processor.jpeg({ quality: options.quality });
      } else if (format === '.png') {
        processor = processor.png({ quality: options.quality });
      } else if (format === '.webp') {
        processor = processor.webp({ quality: options.quality });
      }
    }
    
    // 格式转换
    if (options.format) {
      processor = processor.toFormat(options.format);
    }
    
    await processor.toFile(outputPath);
    
    // 获取处理后的图片信息
    const metadata = await sharp(outputPath).metadata();
    const stats = await fs.stat(outputPath);
    
    return {
      success: true,
      outputPath: outputPath,
      width: metadata.width,
      height: metadata.height,
      format: metadata.format,
      size: stats.size
    };
    
  } catch (error) {
    throw new Error(`图片处理失败: ${error.message}`);
  }
}

// Excel文件处理
function processExcelFile(filePath, operation, data = null) {
  try {
    switch (operation) {
      case 'read':
        const workbook = XLSX.readFile(filePath);
        const sheetNames = workbook.SheetNames;
        const sheets = {};
        
        sheetNames.forEach(sheetName => {
          sheets[sheetName] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
        });
        
        return { success: true, sheets: sheets };
        
      case 'write':
        const newWorkbook = XLSX.utils.book_new();
        
        Object.keys(data).forEach(sheetName => {
          const worksheet = XLSX.utils.json_to_sheet(data[sheetName]);
          XLSX.utils.book_append_sheet(newWorkbook, worksheet, sheetName);
        });
        
        XLSX.writeFile(newWorkbook, filePath);
        return { success: true, message: `Excel文件已保存到 ${filePath}` };
        
      default:
        throw new Error(`不支持的Excel操作: ${operation}`);
    }
  } catch (error) {
    throw new Error(`Excel处理失败: ${error.message}`);
  }
}

// 文件压缩
async function createZipArchive(sourceDir, outputPath, options = {}) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outputPath);
    const archive = archiver('zip', {
      zlib: { level: options.compressionLevel || 9 }
    });
    
    output.on('close', () => {
      resolve({
        success: true,
        outputPath: outputPath,
        totalBytes: archive.pointer()
      });
    });
    
    archive.on('error', (err) => {
      reject(new Error(`压缩失败: ${err.message}`));
    });
    
    archive.pipe(output);
    archive.directory(sourceDir, false);
    archive.finalize();
  });
}

// 文件解压
async function extractZipArchive(zipPath, outputDir) {
  try {
    await fs.ensureDir(outputDir);
    
    await fs.createReadStream(zipPath)
      .pipe(unzipper.Extract({ path: outputDir }))
      .promise();
      
    return {
      success: true,
      outputDir: outputDir,
      message: `文件已解压到 ${outputDir}`
    };
  } catch (error) {
    throw new Error(`解压失败: ${error.message}`);
  }
}

// 批量文件操作
async function batchFileOperation(directory, operation, pattern = '*', options = {}) {
  try {
    const files = await fs.readdir(directory);
    const matchingFiles = files.filter(file => {
      if (pattern === '*') return true;
      return file.includes(pattern);
    });
    
    const results = [];
    
    for (const file of matchingFiles) {
      const filePath = path.join(directory, file);
      const stats = await fs.stat(filePath);
      
      if (!stats.isFile()) continue;
      
      switch (operation) {
        case 'list':
          results.push({
            name: file,
            path: filePath,
            size: stats.size,
            modified: stats.mtime,
            type: mime.lookup(file) || 'unknown'
          });
          break;
          
        case 'resize_images':
          if (mime.lookup(file)?.startsWith('image/')) {
            const outputPath = path.join(
              options.outputDir || directory,
              `resized_${file}`
            );
            
            const result = await processImage(filePath, outputPath, {
              width: options.width,
              height: options.height,
              quality: options.quality
            });
            
            results.push(result);
          }
          break;
          
        case 'delete':
          await fs.remove(filePath);
          results.push({ deleted: filePath });
          break;
      }
    }
    
    return { success: true, results: results };
  } catch (error) {
    throw new Error(`批量操作失败: ${error.message}`);
  }
}

// 列出所有工具
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "process_image",
        description: "处理图片（调整大小、压缩、格式转换）",
        inputSchema: {
          type: "object",
          properties: {
            input_path: { type: "string", description: "输入图片路径" },
            output_path: { type: "string", description: "输出图片路径" },
            width: { type: "number", description: "目标宽度（可选）" },
            height: { type: "number", description: "目标高度（可选）" },
            quality: { type: "number", description: "质量（1-100，可选）" },
            format: { type: "string", description: "输出格式（jpg, png, webp等，可选）" }
          },
          required: ["input_path", "output_path"]
        }
      },
      {
        name: "process_excel",
        description: "处理Excel文件（读取或写入）",
        inputSchema: {
          type: "object",
          properties: {
            file_path: { type: "string", description: "Excel文件路径" },
            operation: { type: "string", description: "操作类型（read或write）" },
            data: { type: "object", description: "写入时的数据（可选）" }
          },
          required: ["file_path", "operation"]
        }
      },
      {
        name: "create_zip",
        description: "创建ZIP压缩文件",
        inputSchema: {
          type: "object",
          properties: {
            source_dir: { type: "string", description: "要压缩的目录" },
            output_path: { type: "string", description: "输出ZIP文件路径" },
            compression_level: { type: "number", description: "压缩级别（1-9，可选）" }
          },
          required: ["source_dir", "output_path"]
        }
      },
      {
        name: "extract_zip",
        description: "解压ZIP文件",
        inputSchema: {
          type: "object",
          properties: {
            zip_path: { type: "string", description: "ZIP文件路径" },
            output_dir: { type: "string", description: "解压输出目录" }
          },
          required: ["zip_path", "output_dir"]
        }
      },
      {
        name: "batch_file_operation",
        description: "批量文件操作（列表、调整图片大小、删除等）",
        inputSchema: {
          type: "object",
          properties: {
            directory: { type: "string", description: "目标目录" },
            operation: { type: "string", description: "操作类型（list, resize_images, delete）" },
            pattern: { type: "string", description: "文件匹配模式（可选，默认*）" },
            options: { type: "object", description: "操作选项（可选）" }
          },
          required: ["directory", "operation"]
        }
      },
      {
        name: "optimize_feedback_images",
        description: "优化反馈系统中的图片（专用工具）",
        inputSchema: {
          type: "object",
          properties: {
            source_dir: { type: "string", description: "图片源目录（默认public/uploads/feedback）" },
            max_width: { type: "number", description: "最大宽度（默认1200）" },
            quality: { type: "number", description: "压缩质量（默认85）" }
          }
        }
      },
      {
        name: "generate_report_excel",
        description: "生成反馈报告Excel文件",
        inputSchema: {
          type: "object",
          properties: {
            data: { type: "array", description: "报告数据" },
            output_path: { type: "string", description: "输出文件路径" },
            template: { type: "string", description: "报告模板类型（可选）" }
          },
          required: ["data", "output_path"]
        }
      }
    ]
  };
});

// 处理工具调用
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  try {
    switch (name) {
      case "process_image":
        const imageResult = await processImage(
          args.input_path,
          args.output_path,
          {
            width: args.width,
            height: args.height,
            quality: args.quality,
            format: args.format
          }
        );
        return {
          content: [
            {
              type: "text",
              text: `图片处理结果:\n${JSON.stringify(imageResult, null, 2)}`
            }
          ]
        };

      case "process_excel":
        const excelResult = processExcelFile(args.file_path, args.operation, args.data);
        return {
          content: [
            {
              type: "text", 
              text: `Excel处理结果:\n${JSON.stringify(excelResult, null, 2)}`
            }
          ]
        };

      case "create_zip":
        const zipResult = await createZipArchive(
          args.source_dir,
          args.output_path,
          { compressionLevel: args.compression_level }
        );
        return {
          content: [
            {
              type: "text",
              text: `压缩结果:\n${JSON.stringify(zipResult, null, 2)}`
            }
          ]
        };

      case "extract_zip":
        const extractResult = await extractZipArchive(args.zip_path, args.output_dir);
        return {
          content: [
            {
              type: "text",
              text: `解压结果:\n${JSON.stringify(extractResult, null, 2)}`
            }
          ]
        };

      case "batch_file_operation":
        const batchResult = await batchFileOperation(
          args.directory,
          args.operation,
          args.pattern,
          args.options || {}
        );
        return {
          content: [
            {
              type: "text",
              text: `批量操作结果:\n${JSON.stringify(batchResult, null, 2)}`
            }
          ]
        };

      case "optimize_feedback_images":
        const sourceDir = args.source_dir || path.join(__dirname, '../../public/uploads/feedback');
        const outputDir = path.join(sourceDir, 'optimized');
        await fs.ensureDir(outputDir);
        
        const optimizeResult = await batchFileOperation(sourceDir, 'resize_images', '*', {
          outputDir: outputDir,
          width: args.max_width || 1200,
          quality: args.quality || 85
        });
        
        return {
          content: [
            {
              type: "text",
              text: `反馈图片优化结果:\n${JSON.stringify(optimizeResult, null, 2)}`
            }
          ]
        };

      case "generate_report_excel":
        const reportData = args.data;
        const workbookData = {};
        
        if (args.template === 'feedback_summary') {
          // 反馈摘要模板
          workbookData['反馈摘要'] = reportData;
        } else {
          // 默认格式
          workbookData['数据'] = reportData;
        }
        
        const reportResult = processExcelFile(args.output_path, 'write', workbookData);
        return {
          content: [
            {
              type: "text",
              text: `报告生成结果:\n${JSON.stringify(reportResult, null, 2)}`
            }
          ]
        };

      default:
        throw new Error(`未知的工具: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: `错误: ${error.message}`
        }
      ],
      isError: true
    };
  }
});

// 启动服务器
async function main() {
  console.log('正在启动文件处理MCP服务器...');
  
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.log('文件处理MCP服务器已启动并准备接受连接');
}

main().catch(console.error);