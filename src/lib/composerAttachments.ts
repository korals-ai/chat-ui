export interface Attachment {
  path: string;
  name: string;
  isDir: boolean;
}

export interface AttachmentsApi {
  add(...items: Attachment[]): void;
}
