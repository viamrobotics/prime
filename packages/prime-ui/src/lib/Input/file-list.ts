// A native file input takes a `FileList`, which has no constructor, so a `DataTransfer` builds one.
export function toFileList(files: File[]): FileList {
	const transfer = new DataTransfer();
	for (const file of files) {
		transfer.items.add(file);
	}

	return transfer.files;
}

export function holdsFiles(list: FileList | null, files: File[]): boolean {
	return list?.length === files.length && files.every((file, index) => list.item(index) === file);
}
