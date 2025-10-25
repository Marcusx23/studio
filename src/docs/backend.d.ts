export interface Backend {
    entities:   { [key: string]: Entity };
    auth:       Auth;
    firestore?: { [key: string]: Firestore };
}

export interface Auth {
    providers: string[];
}

export interface Entity {
    title:       string;
    type:        "object";
    description: string;
    properties:  { [key: string]: Property };
    required:    string[];
}

export interface Property {
    type:        string;
    description: string;
    format?:     string;
    enum?:       string[];
    properties?: { [key: string]: Properties };
}

export interface Properties {
    type: string;
}

export interface Firestore {
    schema:      Schema;
    description: string;
}

export interface Schema {
    $ref: string;
}

export type User = {
    name:      string;
    email:     string;
    role:      "Admin" | "Doctor" | "Nurse" | "Staff";
    createdAt: string;
    status:    "Active" | "Inactive";
}
export type Client = {
    firstName:       string;
    middleName:      string;
    lastName:        string;
    studentNo:       string;
    birthday:        string;
    age:             number;
    height:          number;
    weight:          number;
    contactNumber:   string;
    category:        string;
    lastVisit:       string;
    parents:         {
        fatherName:    string;
        fatherContact: string;
        motherName:    string;
        motherContact: string;
        guardianName:  string;
        guardianContact: string;
    };
    academics:       {
        schoolLevel: string;
        gradeLevel:  string;
        strand:      string;
        course:      string;
        section:     string;
    };
    createdAt:       string;
    updatedAt:       string;
}
export type Consultation = {
    clientId:   string;
    doctorName: string;
    notes:      string;
    diagnosis:  string;
    date:       string;
}
export type InventoryItem = {
    medicineName: string;
    stock:        number;
    type:         string;
    batchNo:      string;
    expiryDate:   string;
}
export type Notification = {
    message: string;
    date:    string;
    read:    boolean;
}
export type StockHistory = {
    medicineId:     string;
    medicineName:   string;
    quantityChange: string;
    newTotalStock:  number;
    user:           string;
    date:           string;
    type:           "stock-in" | "dispensed" | "adjustment";
}
