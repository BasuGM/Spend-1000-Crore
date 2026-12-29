export type Category = 'everyday'|'luxury'|'real-estate'|'businesses'|'infrastructure'
export type Basis = 'menu'|'estimate'|'retail'|'listing'|'deal'|'proxy'|'project'
export interface Product {
 id:string; name:string; category:Category; price:number; maxQuantity:number;
 unit:string; image:string; description:string; sourceIds:string[]; basis:Basis
}
export interface Source {
 id:string; url:string; publisherDomain:string; reviewed:string; basis:Basis; benchmark:string
}
export const START_INR=100_000_000_000
export const BLOCK_INR=100_000_000
