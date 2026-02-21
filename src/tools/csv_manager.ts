import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';

export class CSVManager {
  static read(filePath: string): any[] {
    try {
      if (!fs.existsSync(filePath)) return [];
      const content = fs.readFileSync(filePath, 'utf-8');
      return parse(content, {
        columns: true,
        skip_empty_lines: true
      });
    } catch (e) {
      console.error(`Error reading ${filePath}:`, e);
      return [];
    }
  }

  static write(filePath: string, data: any[]): void {
    try {
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      
      const content = stringify(data, { header: true });
      fs.writeFileSync(filePath, content, 'utf-8');
    } catch (e) {
      console.error(`Error writing ${filePath}:`, e);
    }
  }

  static append(filePath: string, row: any): void {
    const data = this.read(filePath);
    data.push(row);
    this.write(filePath, data);
  }

  static update(filePath: string, keyCol: string, keyValue: string, updates: any): boolean {
    const data = this.read(filePath);
    let updated = false;
    for (const row of data) {
      if (row[keyCol] === keyValue) {
        Object.assign(row, updates);
        updated = true;
        break;
      }
    }
    if (updated) this.write(filePath, data);
    return updated;
  }

  static delete(filePath: string, keyCol: string, keyValue: string): boolean {
    const data = this.read(filePath);
    const initialLength = data.length;
    const filtered = data.filter(row => row[keyCol] !== keyValue);
    if (filtered.length < initialLength) {
      this.write(filePath, filtered);
      return true;
    }
    return false;
  }
}
