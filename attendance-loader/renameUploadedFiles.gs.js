function renameUploadedFiles(fileId, className, classDate) {
    var file = DriveApp.getFileById(fileId);
    
    file.setName(`${className}-${classDate}.csv`);
}

