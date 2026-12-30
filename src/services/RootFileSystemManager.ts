/**
 * node-lxkit
 * Copyright (C) 2026 Amir Czwink (amir130@hotmail.de)
 * 
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * 
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 * 
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * */
import crypto from "crypto";
import { Injectable } from "@aczwink/acts-util-node";
import { FileSystemManager } from "./FileSystemManager";
import { CommandExecutor } from "./CommandExecutor";
import { MachineConnection } from "../model/MachineConnection";

interface FilePermissions
{
    gid: number;
    mode: number;
    uid: number;
}

@Injectable
export class RootFileSystemManager
{
    constructor(private fileSystemManager: FileSystemManager, private commandExecutor: CommandExecutor)
    {
    }

    //Public methods
    public async ChangeOwnerAndGroup(connection: MachineConnection, remotePath: string, uid: number, gid: number, recursive?: boolean)
    {
        const recursiveArgs = (recursive === true) ? ["-R"] : [];
        await this.commandExecutor.ExecuteCommand(connection, "sudo", "chown", ...recursiveArgs, uid + ":" + gid, remotePath);
    }

    public async CopyFile(connection: MachineConnection, sourceFilePath: string, targetFilePath: string)
    {
        await this.commandExecutor.ExecuteCommand(connection, "sudo", "cp", sourceFilePath, targetFilePath);
    }

    public async CreateDirectory(connection: MachineConnection, remotePath: string)
    {
        await this.commandExecutor.ExecuteCommand(connection, "sudo", "mkdir", remotePath);
    }

    public async CreateDirectoryTree(connection: MachineConnection, remotePath: string)
    {
        await this.commandExecutor.ExecuteCommand(connection, "sudo", "mkdir", "-p", remotePath);
    }

    public async RemoveDirectoryRecursively(connection: MachineConnection, remotePath: string)
    {
        await this.commandExecutor.ExecuteCommand(connection, "sudo", "rm", "-rf", remotePath);
    }

    public async UnlinkFile(connection: MachineConnection, remotePath: string)
    {
        await this.commandExecutor.ExecuteCommand(connection, "sudo", "rm", remotePath);
    }

    public async WriteTextFile(connection: MachineConnection, filePath: string, text: string, permissions: FilePermissions)
    {
        const tempPath = this.RequestTempPath(connection);
        await this.fileSystemManager.WriteTextFile(connection, tempPath, text, permissions.mode);
        
        await this.ChangeOwnerAndGroup(connection, tempPath, permissions.uid, permissions.gid);
        
        await this.commandExecutor.ExecuteCommand(connection, "sudo", "mv", "-f", tempPath, filePath);
    }

    //Private methods
    private RequestTempPath(connection: MachineConnection)
    {
        const tempRootPath = "/tmp/node-lxkit-";
        
        //TODO: do this differently
        return tempRootPath + crypto.pseudoRandomBytes(16).toString("hex");
    }
}