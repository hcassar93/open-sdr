import { CSVManager } from '../tools/csv_manager.js';
import path from 'path';
import fs from 'fs';

const DATA_DIR = path.resolve('data');

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface Product {
  name: string;
  description: string;
  valueProp: string;
  differentiator?: string;
  pricingModel?: string;
}

export interface Persona {
  title: string;
  description: string;
  painPoints?: string;
  goals?: string;
  objections?: string;
  triggers?: string;
}

export interface Region {
  name: string;
  definition?: string;
  priority?: number;
  estimatedTargets?: number;
}

export interface Target {
  name: string;
  domain: string;
  description: string;
  personaFit?: string;
  signals?: string;
}

export interface Contact {
  name: string;
  role: string;
  linkedin?: string;
  email?: string;
  notes?: string;
  researchNotes?: string;
}

// ============================================================================
// SDR SKILL SET
// 
// New data model:
// - product.csv: What you're selling
// - personas.csv: Who you're targeting (buyer personas)
// - regions.csv: Market segments (kept small for git limits)
// - regions/{region_id}/targets.csv: Companies in that region
// - regions/{region_id}/targets/{target_id}/contacts.csv: People at that company
//
// IMPORTANT: Git has file size limits (~50-100MB). Regions should be small
// enough that targets.csv won't exceed this. The agent should help users
// break down regions appropriately.
// ============================================================================

export class SDRSkillSet {
  
  // --------------------------------------------------------------------------
  // PRODUCT (What you're selling)
  // --------------------------------------------------------------------------
  
  /**
   * Define what you're selling - the offer/product.
   */
  static setProduct(product: Product): string {
    const file = path.join(DATA_DIR, 'product.csv');
    const id = 'product_' + Date.now().toString();
    
    const record = {
      id,
      name: product.name,
      description: product.description,
      value_prop: product.valueProp,
      differentiator: product.differentiator || '',
      pricing_model: product.pricingModel || '',
      created_at: new Date().toISOString()
    };
    
    // Product is singular - overwrite
    CSVManager.write(file, [record]);
    console.log(`✅ Product defined: ${product.name}`);
    return id;
  }

  /**
   * Get the current product definition
   */
  static getProduct(): any | null {
    const file = path.join(DATA_DIR, 'product.csv');
    const products = CSVManager.read(file);
    return products[0] || null;
  }

  // --------------------------------------------------------------------------
  // PERSONAS (Who you're targeting)
  // --------------------------------------------------------------------------

  /**
   * Add a buyer persona - who you're targeting.
   * You can have multiple personas (e.g., "CTO", "VP Engineering", "Founder")
   */
  static addPersona(persona: Persona): string {
    const file = path.join(DATA_DIR, 'personas.csv');
    const id = 'persona_' + Date.now().toString();
    
    const record = {
      id,
      title: persona.title,
      description: persona.description,
      pain_points: persona.painPoints || '',
      goals: persona.goals || '',
      objections: persona.objections || '',
      triggers: persona.triggers || '',
      created_at: new Date().toISOString()
    };
    
    CSVManager.append(file, record);
    console.log(`✅ Persona added: ${persona.title}`);
    return id;
  }

  /**
   * Get all personas
   */
  static getPersonas(): any[] {
    const file = path.join(DATA_DIR, 'personas.csv');
    return CSVManager.read(file);
  }

  /**
   * Update a persona
   */
  static updatePersona(personaId: string, updates: Partial<Persona>): boolean {
    const file = path.join(DATA_DIR, 'personas.csv');
    const updateData: any = {};
    if (updates.title) updateData.title = updates.title;
    if (updates.description) updateData.description = updates.description;
    if (updates.painPoints) updateData.pain_points = updates.painPoints;
    if (updates.goals) updateData.goals = updates.goals;
    if (updates.objections) updateData.objections = updates.objections;
    if (updates.triggers) updateData.triggers = updates.triggers;
    return CSVManager.update(file, 'id', personaId, updateData);
  }

  // --------------------------------------------------------------------------
  // REGIONS (Market segments)
  // --------------------------------------------------------------------------

  /**
   * Add a region/market segment.
   * 
   * IMPORTANT: Keep regions small enough that targets won't exceed git limits.
   * If you expect >10,000 targets in a region, consider breaking it down further.
   */
  static addRegion(region: Region): string {
    const file = path.join(DATA_DIR, 'regions.csv');
    const id = 'region_' + Date.now().toString();
    
    // Create region directory structure
    const regionDir = path.join(DATA_DIR, 'regions', id);
    fs.mkdirSync(regionDir, { recursive: true });
    fs.mkdirSync(path.join(regionDir, 'targets'), { recursive: true });
    
    // Initialize empty targets file
    CSVManager.write(path.join(regionDir, 'targets.csv'), []);
    
    const record = {
      id,
      name: region.name,
      definition: region.definition || '',
      priority: region.priority ?? 1,
      estimated_targets: region.estimatedTargets ?? 0,
      status: 'active',
      created_at: new Date().toISOString()
    };
    
    CSVManager.append(file, record);
    console.log(`✅ Region added: ${region.name}`);
    return id;
  }

  /**
   * Get all regions
   */
  static getRegions(): any[] {
    const file = path.join(DATA_DIR, 'regions.csv');
    return CSVManager.read(file);
  }

  /**
   * Update a region
   */
  static updateRegion(regionId: string, updates: Partial<Region & { status: string }>): boolean {
    const file = path.join(DATA_DIR, 'regions.csv');
    const updateData: any = { ...updates };
    if (updates.estimatedTargets !== undefined) {
      updateData.estimated_targets = updates.estimatedTargets;
      delete updateData.estimatedTargets;
    }
    return CSVManager.update(file, 'id', regionId, updateData);
  }

  // --------------------------------------------------------------------------
  // TARGETS (Companies in a region)
  // --------------------------------------------------------------------------

  /**
   * Add a target company to a region.
   */
  static addTarget(regionId: string, target: Target): string {
    const targetsFile = path.join(DATA_DIR, 'regions', regionId, 'targets.csv');
    const id = 'target_' + Date.now().toString() + '_' + Math.random().toString(36).substr(2, 4);
    
    // Create target directory for contacts
    const targetDir = path.join(DATA_DIR, 'regions', regionId, 'targets', id);
    fs.mkdirSync(targetDir, { recursive: true });
    
    // Initialize empty contacts file for this target
    CSVManager.write(path.join(targetDir, 'contacts.csv'), []);
    
    const record = {
      id,
      region_id: regionId,
      name: target.name,
      domain: target.domain,
      description: target.description,
      persona_fit: target.personaFit || '',
      signals: target.signals || '',
      status: 'identified',
      created_at: new Date().toISOString()
    };
    
    CSVManager.append(targetsFile, record);
    console.log(`✅ Target added: ${target.name} (${target.domain})`);
    return id;
  }

  /**
   * Get all targets in a region
   */
  static getTargets(regionId: string): any[] {
    const file = path.join(DATA_DIR, 'regions', regionId, 'targets.csv');
    return CSVManager.read(file);
  }

  /**
   * Update a target
   */
  static updateTarget(regionId: string, targetId: string, updates: Partial<Target & { status: string }>): boolean {
    const file = path.join(DATA_DIR, 'regions', regionId, 'targets.csv');
    const updateData: any = { ...updates };
    if (updates.personaFit !== undefined) {
      updateData.persona_fit = updates.personaFit;
      delete updateData.personaFit;
    }
    return CSVManager.update(file, 'id', targetId, updateData);
  }

  // --------------------------------------------------------------------------
  // CONTACTS (People at a target company)
  // --------------------------------------------------------------------------

  /**
   * Add a contact at a target company.
   * Each target has its own contacts.csv with 2-5 key people.
   */
  static addContact(regionId: string, targetId: string, contact: Contact): string {
    const contactsFile = path.join(DATA_DIR, 'regions', regionId, 'targets', targetId, 'contacts.csv');
    const id = 'contact_' + Date.now().toString() + '_' + Math.random().toString(36).substr(2, 4);
    
    const record = {
      id,
      target_id: targetId,
      name: contact.name,
      role: contact.role,
      linkedin: contact.linkedin || '',
      email: contact.email || '',
      notes: contact.notes || '',
      research_notes: contact.researchNotes || '',
      status: 'identified',
      created_at: new Date().toISOString()
    };
    
    CSVManager.append(contactsFile, record);
    console.log(`✅ Contact added: ${contact.name} (${contact.role})`);
    return id;
  }

  /**
   * Get all contacts for a target
   */
  static getContacts(regionId: string, targetId: string): any[] {
    const file = path.join(DATA_DIR, 'regions', regionId, 'targets', targetId, 'contacts.csv');
    return CSVManager.read(file);
  }

  /**
   * Update a contact
   */
  static updateContact(regionId: string, targetId: string, contactId: string, updates: Partial<Contact & { status: string }>): boolean {
    const file = path.join(DATA_DIR, 'regions', regionId, 'targets', targetId, 'contacts.csv');
    const updateData: any = { ...updates };
    if (updates.researchNotes !== undefined) {
      updateData.research_notes = updates.researchNotes;
      delete updateData.researchNotes;
    }
    return CSVManager.update(file, 'id', contactId, updateData);
  }

  /**
   * Get all contacts across all targets in a region (for overview)
   */
  static getAllContactsInRegion(regionId: string): any[] {
    const targets = this.getTargets(regionId);
    const allContacts: any[] = [];
    
    for (const target of targets) {
      const contacts = this.getContacts(regionId, target.id);
      for (const contact of contacts) {
        allContacts.push({
          ...contact,
          targetName: target.name,
          targetDomain: target.domain
        });
      }
    }
    
    return allContacts;
  }
}


