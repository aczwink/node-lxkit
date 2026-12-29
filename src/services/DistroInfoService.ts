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
import { Dictionary } from "@aczwink/acts-util-core";
import { Injectable } from "@aczwink/acts-util-node";
import { MachineConnection } from "../model/MachineConnection";
import { CommandExecutor } from "./CommandExecutor";
import { Distribution } from "../model/Distribution";

@Injectable
export class DistroInfoService
{
    constructor(private commandExecutor: CommandExecutor)
    {
    }

    //Public methods
    public async FetchDistributionType(connection: MachineConnection): Promise<Distribution>
    {
        const id = await this.FetchId(connection);
        switch(id)
        {
            case "arch":
                return Distribution.Arch;
            case "debian":
                return Distribution.Debian;
            case "ubuntu":
                return Distribution.Ubuntu;
        }

        throw new Error("Distribution not supported: " + id);
    }

    public async FetchId(connection: MachineConnection)
    {
        const result = await this.FetchFields(connection);
        return result.ID!;
    }

    //Private methods
    private async FetchFields(connection: MachineConnection)
    {
        const fields = await this.commandExecutor.ExecuteBufferedCommand(connection, "cat", "/etc/*release");
        const lines = fields.stdOut.split("\n");
        const result: Dictionary<string> = {};

        for (let index = 0; index < lines.length; index++)
        {
            const line = lines[index]!.trim();
            const split = line.split("=");
            if(split.length === 2)
            {
                let value = split[1]!.trim();
                if( (value.length >= 2) && (value[0] == '"') && (value[value.length-1] == '"') )
                    value = value.substr(1, value.length - 2);
                result[split[0]!] = value;
            }
        }

        return result;
    }
}