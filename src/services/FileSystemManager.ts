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
import path from "path";
import { Injectable } from "@aczwink/acts-util-node";
import { FileType, MachineConnection } from "../model/MachineConnection";

@Injectable
export class FileSystemManager
{
    //Public methods
    public async CreateTempDirectory(connection: MachineConnection)
    {
        return await connection.CreateTempDirectory();
    }

    public async ListDirectoryContents(connection: MachineConnection, dirPath: string)
    {
        return await connection.ListDirectoryContents(dirPath);
    }

    /**
     * 
     * @param connection
     * @param filePath 
     * @returns null if file does not exist
     */
    public async QueryFileStatus(connection: MachineConnection, filePath: string)
    {
        return await connection.QueryFileStatus(filePath);
    }

    public async ReadFile(connection: MachineConnection, filePath: string)
    {
        return await connection.ReadFile(filePath);
    }

    public async ReadTextFile(connection: MachineConnection, filePath: string)
    {
        const buffer = await connection.ReadFile(filePath);
        return buffer.toString("utf-8");
    }

    public async RemoveDirectory(connection: MachineConnection, dirPath: string)
    {
        return await connection.RemoveDirectory(dirPath);
    }

    public async RemoveDirectoryRecursively(connection: MachineConnection, dirPath: string)
    {
        const contents = await this.ListDirectoryContents(connection, dirPath);
        for (const child of contents)
        {
            const childPath = path.join(dirPath, child);
            const status = await this.QueryFileStatus(connection, childPath);

            if(status!.type === FileType.Directory)
                await this.RemoveDirectoryRecursively(connection, childPath);
            else
                await this.UnlinkFile(connection, childPath);
        }

        await this.RemoveDirectory(connection, dirPath);
    }

    public StreamFile(connection: MachineConnection, filePath: string)
    {
        return connection.StreamFile(filePath);
    }

    public async UnlinkFile(connection: MachineConnection, filePath: string)
    {
        await connection.UnlinkFile(filePath);
    }

    public async WriteFile(connection: MachineConnection, filePath: string, content: Buffer, mode?: number)
    {
        await connection.WriteFile(filePath, content, mode);
    }

    public async WriteTextFile(connection: MachineConnection, filePath: string, content: string, mode?: number)
    {
        await this.WriteFile(connection, filePath, Buffer.from(content, "utf-8"), mode);
    }
}